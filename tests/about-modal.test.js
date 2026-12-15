import { afterEach, expect, it, vi } from 'vitest';
import { createAboutModal, initOJ } from '../src/js/index.js';

const handles = [];
const complete = {
  appName: 'Example app',
  logo: '/local/logo.png',
  version: '1.2.3',
  description: 'Local application metadata',
  author: 'Maintainer',
  license: 'MIT',
  website: 'https://example.com',
  sourceCode: 'https://example.com/source',
  onOpenExternal: vi.fn(),
};
function create(config = {}) {
  const handle = createAboutModal({ ...complete, ...config });
  handles.push(handle);
  return handle;
}
function mount(config) {
  const about = create(config);
  // jsdom has no native dialog implementation. Browser tests cover the real
  // modal, inertness, focus trap and Escape in Chromium, Firefox and WebKit.
  about.node.showModal = vi.fn(() => {
    about.node.open = true;
  });
  about.node.close = vi.fn((value = '') => {
    if (!about.node.open) return;
    about.node.open = false;
    about.node.returnValue = value;
    about.node.dispatchEvent(new Event('close'));
  });
  document.body.append(about.node);
  return about;
}
function opener() {
  const button = document.createElement('button');
  document.body.append(button);
  button.focus();
  return button;
}
afterEach(() => {
  handles.splice(0).forEach((handle) => handle.dispose());
  vi.unstubAllGlobals();
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

it('creates an unmounted, named native dialog with fixed labels, icons and action order', () => {
  const { node } = create({
    accent: '#4D8DFF',
    labels: { website: 'Custom', sourceCode: 'Reordered' },
    headingLevel: 6,
  });
  expect(node.isConnected).toBe(false);
  expect(node.tagName).toBe('DIALOG');
  expect(node.classList.contains('oj-dialog')).toBe(true);
  expect(node.classList.contains('oj-theme')).toBe(true);
  expect(node.getAttribute('aria-labelledby')).toBe(
    node.querySelector('h2').id,
  );
  expect(node.style.getPropertyValue('--oj-accent')).toBe('#4D8DFF');
  expect(node.hasAttribute('data-oj-theme')).toBe(false);
  const buttons = [...node.querySelectorAll('button')];
  expect(buttons.map((button) => button.textContent)).toEqual([
    'Website',
    'Source code',
    'Close',
  ]);
  expect(buttons.map((button) => button.className)).toEqual(
    Array(3).fill('oj-button oj-button-secondary oj-about-panel-action'),
  );
  expect(buttons.map((button) => button.querySelector('i').className)).toEqual([
    'fa-solid fa-arrow-up-right-from-square',
    'fa-solid fa-arrow-up-right-from-square',
    'fa-solid fa-xmark',
  ]);
  expect(buttons.every((button) => button.type === 'button')).toBe(true);
  expect(
    buttons.every(
      (button) =>
        button.querySelector('i').getAttribute('aria-hidden') === 'true',
    ),
  ).toBe(true);
  expect(buttons[2].autofocus).toBe(true);
});

it('retains a Close action with minimal metadata and supports a single external action', () => {
  const about = create({ website: null, sourceCode: null, version: null });
  expect(about.node.querySelectorAll('button')).toHaveLength(1);
  expect(about.node.querySelector('button').textContent).toBe('Close');
  const single = create({ website: null });
  expect(
    [...single.node.querySelectorAll('button')].map(
      (button) => button.textContent,
    ),
  ).toEqual(['Source code', 'Close']);
});

it('owns dialog behavior independently of initOJ and restores the explicit opener', () => {
  const trigger = opener();
  const about = mount();
  const cleanup = initOJ(about.node);
  cleanup(); // A second initializer cannot take ownership of this factory.
  const opened = vi.fn();
  const closed = vi.fn();
  about.node.addEventListener('oj:open', opened);
  about.node.addEventListener('oj:close', closed);
  expect(about.open(trigger)).toBe(about.node);
  about.open(trigger);
  expect(about.node.showModal).toHaveBeenCalledTimes(1);
  expect(opened).toHaveBeenCalledTimes(1);
  expect(document.activeElement.textContent).toBe('Close');
  about.node.querySelector('[data-oj-dialog-close]').click();
  expect(about.node.open).toBe(false);
  expect(document.activeElement).toBe(trigger);
  expect(closed.mock.calls[0][0].detail).toEqual({
    dialog: about.node,
    returnValue: 'close',
  });
  about.open();
  expect(about.node.returnValue).toBe('');
  about.close();
  expect(document.activeElement).toBe(trigger);
  expect(closed).toHaveBeenCalledTimes(2);
});

it('delegates links, bubbles host failures from the dialog and releases actions on disposal', async () => {
  const error = new Error('Host unavailable');
  const callback = vi.fn().mockRejectedValue(error);
  const about = mount({ onOpenExternal: callback });
  const errors = vi.fn();
  about.node.addEventListener('oj:openerror', errors);
  about.node.querySelector('button').click();
  await Promise.resolve();
  expect(callback).toHaveBeenCalledExactlyOnceWith(complete.website);
  expect(errors.mock.calls[0][0].detail).toEqual({
    url: complete.website,
    error,
  });
  about.dispose();
  about.node.querySelector('button').click();
  expect(callback).toHaveBeenCalledTimes(1);
});

it('disposes idempotently, closes and returns focus without removing host DOM', () => {
  const trigger = opener();
  const about = mount();
  about.open();
  about.dispose();
  about.dispose();
  expect(about.node.open).toBe(false);
  expect(about.node.isConnected).toBe(true);
  expect(document.activeElement).toBe(trigger);
  expect(() => about.open()).toThrow('disposed');
  expect(() => about.close()).not.toThrow();
});

it('renders untrusted metadata literally and validates colors and destinations', () => {
  const text = '<img src=x onerror="bad()"><script>bad()</script>';
  const about = create({
    appName: text,
    description: text,
    version: text,
    logo: null,
  });
  expect(about.node.querySelector('h2').textContent).toBe(text);
  expect(about.node.querySelector('p').textContent).toBe(text);
  expect(about.node.querySelectorAll('img, script')).toHaveLength(0);
  for (const accent of ['', ' ', 42, 'not-a-color', 'red; background: blue'])
    expect(() => create({ accent })).toThrow(TypeError);
  expect(() => create({ website: 'javascript:bad()' })).toThrow(TypeError);
  expect(() => create({ onOpenExternal: null })).toThrow(TypeError);
  expect(() => createAboutModal()).toThrow(TypeError);
});

it('imports without browser globals and creates all nodes in the supplied document', async () => {
  const supplied = document;
  vi.stubGlobal('document', undefined);
  vi.stubGlobal('window', undefined);
  const runtime = await import('../src/js/about-modal.js');
  expect(() => runtime.createAboutModal({ appName: 'App' })).toThrow(
    'document',
  );
  const about = runtime.createAboutModal({
    appName: 'App',
    document: supplied,
  });
  handles.push(about);
  expect(about.node.ownerDocument).toBe(supplied);
  expect(
    [...about.node.querySelectorAll('*')].every(
      (node) => node.ownerDocument === supplied,
    ),
  ).toBe(true);
});

it('uses fixed German metadata and action labels when requested', () => {
  const { node } = create({ language: 'de' });
  expect(node.lang).toBe('de');
  expect(
    [...node.querySelectorAll('dt, button')].map((item) => item.textContent),
  ).toEqual([
    'Version',
    'Autor',
    'Lizenz',
    'Website',
    'Quellcode',
    'Schließen',
  ]);
});
