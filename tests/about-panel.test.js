import { afterEach, expect, it, vi } from 'vitest';
import { createAboutPanel, initOJ } from '../src/js/index.js';

const handles = [];
function mount(config = {}) {
  const panel = createAboutPanel({ appName: 'Example App', ...config });
  handles.push(panel);
  document.body.append(panel.node);
  return panel;
}
afterEach(() => {
  handles.splice(0).forEach((panel) => panel.dispose());
  vi.unstubAllGlobals();
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

it('creates an unmounted named section with a native heading, optional logo and copyable metadata', () => {
  const panel = createAboutPanel({
    appName: '  PineFetch  ',
    logo: '/assets/pinefetch.png',
    version: '1.0.0',
    description: 'Download and organize local media.',
    author: 'Oliver',
    license: 'MIT',
  });
  handles.push(panel);
  const { node } = panel;
  expect(node.isConnected).toBe(false);
  expect(node.tagName).toBe('SECTION');
  expect(node.classList.contains('oj-panel')).toBe(true);
  const heading = node.querySelector('h2');
  expect(heading.textContent).toBe('PineFetch');
  expect(node.getAttribute('aria-labelledby')).toBe(heading.id);
  const logo = node.querySelector('img');
  expect(logo.getAttribute('src')).toBe('/assets/pinefetch.png');
  expect([logo.width, logo.height, logo.alt]).toEqual([64, 64, '']);
  expect(node.querySelector('.oj-about-panel-description').textContent).toBe(
    'Download and organize local media.',
  );
  expect(
    [...node.querySelectorAll('dl dt')].map((element) => element.textContent),
  ).toEqual(['Version', 'Author', 'License']);
  expect(
    [...node.querySelectorAll('dl dd')].map((element) => element.textContent),
  ).toEqual(['1.0.0', 'Oliver', 'MIT']);
  const version = node.querySelector('.oj-about-panel-version');
  expect(version.classList.contains('oj-badge')).toBe(true);
  expect(version.closest('button, a')).toBeNull();
  expect(node.querySelector('.oj-about-panel-actions')).toBeNull();
});

it('omits empty optional values and their containers without placeholder rows or actions', () => {
  const { node } = mount({
    logo: '   ',
    logoAlt: null,
    version: null,
    description: '\n\t',
    author: '',
    license: undefined,
    website: ' ',
    sourceCode: null,
  });
  expect(node.querySelectorAll('img, p, dl, dt, dd, button')).toHaveLength(0);
  expect(node.querySelector('.oj-about-panel-actions')).toBeNull();
  expect(node.querySelector('.oj-about-panel-meta')).toBeNull();
  expect(node.textContent).toBe('Example App');
});

it('uses requested heading semantics, unique identifiers and the supplied document', () => {
  for (const headingLevel of [1, 2, 3, 4, 5, 6]) {
    const { node } = mount({ headingLevel });
    expect(node.querySelector(`h${headingLevel}`).textContent).toBe(
      'Example App',
    );
  }
  const ids = [...document.querySelectorAll('.oj-about-panel-title')].map(
    (heading) => heading.id,
  );
  expect(new Set(ids).size).toBe(ids.length);
  const otherDocument = document.implementation.createHTMLDocument('Other');
  const panel = createAboutPanel({
    appName: 'Other app',
    document: otherDocument,
  });
  handles.push(panel);
  expect(panel.node.ownerDocument).toBe(otherDocument);
  expect(panel.node.querySelector('h2').ownerDocument).toBe(otherDocument);
});

it('renders all untrusted text and localization literally without generating HTML', () => {
  const untrusted = '<img src=x onerror="alert(1)"><script>bad()</script>';
  const { node } = mount({
    appName: untrusted,
    version: untrusted,
    description: untrusted,
    author: untrusted,
    license: untrusted,
    website: 'https://example.com',
    sourceCode: 'https://example.com/source',
    labels: {
      version: '<b>Version</b>',
      author: '<b>Author</b>',
      license: '<b>License</b>',
      website: '<b>Website</b>',
      sourceCode: '<b>Source</b>',
    },
    onOpenExternal: vi.fn(),
  });
  expect(node.querySelectorAll('img, script, b, a')).toHaveLength(0);
  expect(node.querySelector('h2').textContent).toBe(untrusted);
  expect(node.querySelector('.oj-about-panel-description').textContent).toBe(
    untrusted,
  );
  expect(
    [...node.querySelectorAll('dd')].map((element) => element.textContent),
  ).toEqual([untrusted, untrusted, untrusted]);
  expect(
    [...node.querySelectorAll('dt')].map((element) => element.textContent),
  ).toEqual(['<b>Version</b>', '<b>Author</b>', '<b>License</b>']);
  expect(
    [...node.querySelectorAll('button')].map((element) => element.textContent),
  ).toEqual(['<b>Website</b>', '<b>Source</b>']);
});

it('uses literal image source/alt attributes and accessible default labels for blank overrides', () => {
  const { node } = mount({
    logo: '/assets/logo.svg',
    logoAlt: '<svg onload="bad()">',
    version: '  1.0.0  ',
    website: 'https://example.com',
    onOpenExternal: vi.fn(),
    labels: { version: ' ', website: null },
  });
  expect(node.querySelector('img').alt).toBe('<svg onload="bad()">');
  expect(node.querySelectorAll('svg')).toHaveLength(0);
  expect(node.querySelector('dt').textContent).toBe('Version');
  expect(node.querySelector('dd').textContent).toBe('1.0.0');
  expect(node.querySelector('button').textContent).toBe('Website');
});

it('validates names, field types, heading levels and labels before creating DOM', () => {
  const create = vi.spyOn(document, 'createElement');
  for (const config of [
    undefined,
    null,
    {},
    { appName: '' },
    { appName: '   ' },
    { appName: 1 },
    { appName: 'App', version: 1 },
    { appName: 'App', logo: {} },
    { appName: 'App', headingLevel: 0 },
    { appName: 'App', headingLevel: 7 },
    { appName: 'App', headingLevel: 1.5 },
    { appName: 'App', headingLevel: '2' },
    { appName: 'App', labels: 'Labels' },
    { appName: 'App', labels: [] },
    { appName: 'App', labels: { website: 1 } },
  ])
    expect(() => createAboutPanel(config)).toThrow(TypeError);
  expect(create).not.toHaveBeenCalled();
});

it('rejects unsafe, relative and malformed URLs and missing callbacks before creating DOM', () => {
  const create = vi.spyOn(document, 'createElement');
  for (const url of [
    'javascript:alert(1)',
    'data:text/html,hi',
    'file:///tmp/app',
    'mailto:test@example.com',
    '//example.com',
    '/relative',
    'https:example.com',
    'https:/example.com',
    'https:///example.com',
    'https://',
    'https://[bad',
    'https://example.com/a b',
    'https://example.com/\npath',
    'https://example.com\\path',
  ]) {
    for (const name of ['website', 'sourceCode'])
      expect(
        () =>
          createAboutPanel({
            appName: 'App',
            [name]: url,
            onOpenExternal: vi.fn(),
          }),
        url,
      ).toThrow(TypeError);
  }
  expect(() =>
    createAboutPanel({ appName: 'App', website: 'https://example.com' }),
  ).toThrow(TypeError);
  expect(() =>
    createAboutPanel({
      appName: 'App',
      sourceCode: 'https://example.com',
      onOpenExternal: null,
    }),
  ).toThrow(TypeError);
  expect(() =>
    createAboutPanel({ appName: 'App', onOpenExternal: 'open' }),
  ).toThrow(TypeError);
  expect(create).not.toHaveBeenCalled();
});

it('routes native action clicks exclusively to the host without navigation, form submission or duplicate initialization', () => {
  const onOpenExternal = vi.fn();
  const open = vi.spyOn(window, 'open');
  const location = window.location.href;
  const panel = mount({
    website: ' https://example.com ',
    sourceCode: 'http://example.com/source?q=one#code',
    onOpenExternal,
  });
  const form = document.createElement('form');
  const submitted = vi.fn((event) => event.preventDefault());
  form.addEventListener('submit', submitted);
  document.body.append(form);
  form.append(panel.node);
  const cleanup = initOJ(panel.node);
  const buttons = [...panel.node.querySelectorAll('button')];
  expect(
    buttons.map((button) => [button.tagName, button.type, button.tabIndex]),
  ).toEqual([
    ['BUTTON', 'button', 0],
    ['BUTTON', 'button', 0],
  ]);
  expect(
    panel.node.querySelectorAll('a, [href], [target], [onclick]'),
  ).toHaveLength(0);
  for (const button of buttons) {
    // Native buttons own Enter/Space activation; this factory adds no duplicate
    // keyboard handler that prevents the browser's normal click behavior.
    for (const key of ['Enter', ' ']) {
      const event = new KeyboardEvent('keydown', {
        key,
        bubbles: true,
        cancelable: true,
      });
      button.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    }
    button.click();
  }
  expect(onOpenExternal.mock.calls).toEqual([
    ['https://example.com'],
    ['http://example.com/source?q=one#code'],
  ]);
  expect(open).not.toHaveBeenCalled();
  expect(window.location.href).toBe(location);
  expect(submitted).not.toHaveBeenCalled();
  cleanup();
});

it('reports synchronous and asynchronous host failures as bubbling namespaced events', async () => {
  const syncError = new Error('Host could not open the URL');
  const asyncError = new Error('Host rejected the action');
  const callback = vi
    .fn()
    .mockImplementationOnce(() => {
      throw syncError;
    })
    .mockRejectedValueOnce(asyncError);
  const { node } = mount({
    website: 'https://example.com',
    sourceCode: 'https://example.com/source',
    onOpenExternal: callback,
  });
  const errors = vi.fn();
  document.body.addEventListener('oj:openerror', errors, { once: false });
  const before = node.innerHTML;
  const buttons = [...node.querySelectorAll('button')];
  buttons[0].click();
  expect(errors).toHaveBeenCalledTimes(1);
  expect(errors.mock.calls[0][0].target).toBe(node);
  expect(errors.mock.calls[0][0].detail).toEqual({
    url: 'https://example.com',
    error: syncError,
  });
  buttons[1].click();
  await Promise.resolve();
  expect(errors).toHaveBeenCalledTimes(2);
  expect(errors.mock.calls[1][0].detail).toEqual({
    url: 'https://example.com/source',
    error: asyncError,
  });
  expect(node.innerHTML).toBe(before);
  document.body.removeEventListener('oj:openerror', errors);
});

it('reports host failures with an explicitly supplied document that has no Window', () => {
  const supplied = document.implementation.createHTMLDocument(
    'Server-rendered document',
  );
  const error = new Error('Host failure');
  const panel = createAboutPanel({
    appName: 'Detached app',
    document: supplied,
    website: 'https://example.com',
    onOpenExternal() {
      throw error;
    },
  });
  handles.push(panel);
  const errors = vi.fn();
  panel.node.addEventListener('oj:openerror', errors);
  expect(() => panel.node.querySelector('button').click()).not.toThrow();
  expect(errors).toHaveBeenCalledTimes(1);
  expect(errors.mock.calls[0][0].detail).toEqual({
    url: 'https://example.com',
    error,
  });
});

it('disposes idempotently without removing consumer DOM and suppresses late asynchronous failures', async () => {
  let reject;
  const pending = new Promise((resolve, fail) => {
    reject = fail;
  });
  const onOpenExternal = vi.fn(() => pending);
  const panel = mount({ website: 'https://example.com', onOpenExternal });
  const errors = vi.fn();
  panel.node.addEventListener('oj:openerror', errors);
  const button = panel.node.querySelector('button');
  button.click();
  const before = panel.node.outerHTML;
  panel.dispose();
  panel.dispose();
  reject(new Error('Late failure'));
  await Promise.resolve();
  expect(errors).not.toHaveBeenCalled();
  button.click();
  expect(onOpenExternal).toHaveBeenCalledTimes(1);
  expect(panel.node.isConnected).toBe(true);
  expect(panel.node.outerHTML).toBe(before);
});

it('keeps independently created panels and their action ownership separate', () => {
  const firstCallback = vi.fn();
  const secondCallback = vi.fn();
  const first = mount({
    website: 'https://first.example',
    onOpenExternal: firstCallback,
  });
  const second = mount({
    website: 'https://second.example',
    onOpenExternal: secondCallback,
  });
  first.dispose();
  first.node.querySelector('button').click();
  second.node.querySelector('button').click();
  expect(firstCallback).not.toHaveBeenCalled();
  expect(secondCallback).toHaveBeenCalledExactlyOnceWith(
    'https://second.example',
  );
});

it('imports safely without browser globals and accepts an explicitly supplied document', async () => {
  const supplied = document;
  vi.stubGlobal('document', undefined);
  vi.stubGlobal('window', undefined);
  const runtime = await import('../src/js/about-panel.js');
  expect(() => runtime.createAboutPanel({ appName: 'App' })).toThrow(
    'document',
  );
  const panel = runtime.createAboutPanel({
    appName: 'SSR host document',
    document: supplied,
  });
  handles.push(panel);
  expect(panel.node.ownerDocument).toBe(supplied);
});
