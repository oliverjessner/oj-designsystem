import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  applyTheme,
  DEFAULT_THEME_STORAGE_KEY,
  initOJ,
  initTheme,
} from '../src/js/index.js';

const cleanups = [];
const own = (cleanup) => {
  cleanups.push(cleanup);
  return cleanup;
};
let media;
let prefersDark;
const toggleMarkup = `<button class="oj-icon-button oj-theme-toggle" data-oj-theme-toggle aria-label="Color mode"><i class="fa-solid fa-sun" aria-hidden="true"></i><i class="fa-solid fa-moon" aria-hidden="true"></i></button>`;
const mount = (
  html = `${toggleMarkup}<button data-oj-theme-toggle>Theme</button>`,
) => {
  const root = document.createElement('section');
  root.innerHTML = html;
  document.body.append(root);
  return root;
};
const preference = (dark) => {
  prefersDark = dark;
  media.dispatchEvent(new Event('change'));
};

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.removeAttribute('data-oj-theme');
  prefersDark = false;
  media = new EventTarget();
  Object.defineProperty(media, 'matches', { get: () => prefersDark });
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => media),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  while (cleanups.length) cleanups.pop()();
  document.body.replaceChildren();
  document.documentElement.removeAttribute('data-oj-theme');
  vi.restoreAllMocks();
});

it('applies saved valid choices synchronously before paint, ahead of defaults or the system', () => {
  expect(DEFAULT_THEME_STORAGE_KEY).toBe('oj-theme');
  prefersDark = true;
  window.localStorage.setItem('oj-theme', 'light');
  expect(applyTheme()).toBe('light');
  expect(document.documentElement.getAttribute('data-oj-theme')).toBe('light');
  expect(applyTheme(document, { defaultTheme: 'dark' })).toBe('light');
  expect(applyTheme(document, { storageKey: null, defaultTheme: 'dark' })).toBe(
    'dark',
  );
  expect(applyTheme(document, { storageKey: null })).toBe('dark');
  preference(false);
  expect(applyTheme()).toBe('light');
});

it('uses the system for absent/invalid/blocked saved values and honors an explicit fallback', () => {
  const root = mount();
  window.localStorage.setItem('oj-theme', 'invalid-theme');
  expect(applyTheme(root)).toBe('light');
  prefersDark = true;
  expect(applyTheme(root)).toBe('dark');
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  expect(applyTheme(root, { defaultTheme: 'light' })).toBe('light');
  expect(applyTheme(root)).toBe('dark');
});

it('synchronizes multiple native toggles without changing consumer labels, icons or styles', () => {
  const root = mount();
  root.style.setProperty('--oj-accent', '#22c55e');
  const buttons = [...root.querySelectorAll('button')];
  const originalIcons = [...buttons[0].children];
  const changes = vi.fn();
  root.addEventListener('oj:themechange', changes);
  own(initTheme(root, { storageKey: 'app-color-mode' }));
  expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual([
    'false',
    'false',
  ]);
  expect(buttons[0].getAttribute('aria-label')).toBe('Color mode');
  expect(buttons[1].getAttribute('aria-label')).toBe('Dark theme');
  buttons[0].querySelector('i').click();
  expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual([
    'true',
    'true',
  ]);
  expect(root.getAttribute('data-oj-theme')).toBe('dark');
  expect(window.localStorage.getItem('app-color-mode')).toBe('dark');
  expect(changes.mock.calls.at(-1)[0].detail).toEqual({
    theme: 'dark',
    source: 'toggle',
  });
  expect([...buttons[0].children]).toEqual(originalIcons);
  expect(root.style.getPropertyValue('--oj-accent')).toBe('#22c55e');
  buttons[1].click();
  expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual([
    'false',
    'false',
  ]);
});

it('tracks system changes until an explicit selection and remains usable when writes fail', () => {
  const root = mount();
  own(initTheme(root));
  preference(true);
  expect(root.getAttribute('data-oj-theme')).toBe('dark');
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('quota');
  });
  expect(() => root.querySelector('button').click()).not.toThrow();
  expect(root.getAttribute('data-oj-theme')).toBe('light');
  preference(false);
  preference(true);
  expect(root.getAttribute('data-oj-theme')).toBe('light');
});

it('keeps saved and configured fixed preferences stable when the system changes', () => {
  const saved = mount();
  const fixed = mount();
  window.localStorage.setItem('saved', 'light');
  own(initTheme(saved, { storageKey: 'saved' }));
  own(initTheme(fixed, { storageKey: null, defaultTheme: 'dark' }));
  preference(true);
  expect(saved.getAttribute('data-oj-theme')).toBe('light');
  preference(false);
  expect(fixed.getAttribute('data-oj-theme')).toBe('dark');
  fixed.querySelector('button').click();
  expect(fixed.getAttribute('data-oj-theme')).toBe('light');
  expect(window.localStorage.getItem('oj-theme')).toBeNull();
});

it('synchronizes storage updates and clears across tabs, while ignoring other keys and session storage', () => {
  const root = mount();
  const changes = vi.fn();
  root.addEventListener('oj:themechange', changes);
  own(initTheme(root, { storageKey: 'shared-theme' }));
  const storage = (key, value, area = window.localStorage) =>
    window.dispatchEvent(
      new StorageEvent('storage', { key, newValue: value, storageArea: area }),
    );
  storage('another-key', 'dark');
  storage('shared-theme', 'dark', window.sessionStorage);
  expect(root.getAttribute('data-oj-theme')).toBe('light');
  storage('shared-theme', 'dark');
  expect(root.getAttribute('data-oj-theme')).toBe('dark');
  expect(changes.mock.calls.at(-1)[0].detail).toEqual({
    theme: 'dark',
    source: 'storage',
  });
  expect(root.querySelector('button').getAttribute('aria-pressed')).toBe(
    'true',
  );
  preference(true);
  preference(false);
  expect(root.getAttribute('data-oj-theme')).toBe('dark');
  storage(null, null);
  expect(root.getAttribute('data-oj-theme')).toBe('light');
  preference(true);
  expect(root.getAttribute('data-oj-theme')).toBe('dark');
  storage('shared-theme', 'invalid');
  preference(false);
  expect(root.getAttribute('data-oj-theme')).toBe('light');
});

it('isolates nested explicit scopes and does not double-toggle bubbling events', () => {
  const outer = mount(
    `${toggleMarkup}<section data-oj-theme="dark">${toggleMarkup}</section>`,
  );
  const inner = outer.querySelector('section');
  const outerButton = outer.querySelector('button');
  const innerButton = inner.querySelector('button');
  own(initTheme(outer, { storageKey: null, defaultTheme: 'light' }));
  expect(innerButton.hasAttribute('aria-pressed')).toBe(false);
  expect(inner.getAttribute('data-oj-theme')).toBe('dark');
  own(initTheme(inner, { storageKey: null, defaultTheme: 'dark' }));
  outerButton.click();
  expect(outer.getAttribute('data-oj-theme')).toBe('dark');
  expect(inner.getAttribute('data-oj-theme')).toBe('dark');
  innerButton.click();
  expect(inner.getAttribute('data-oj-theme')).toBe('light');
  expect(outer.getAttribute('data-oj-theme')).toBe('dark');
  expect(innerButton.getAttribute('aria-pressed')).toBe('false');
  expect(outerButton.getAttribute('aria-pressed')).toBe('true');
});

it('transfers nested button ownership while retaining the original attributes for cleanup', () => {
  const outer = mount(`<section>${toggleMarkup}</section>`);
  const inner = outer.querySelector('section');
  const button = inner.querySelector('button');
  const original = button.outerHTML;
  const disposeOuter = own(
    initTheme(outer, { storageKey: null, defaultTheme: 'light' }),
  );
  const disposeInner = own(
    initTheme(inner, { storageKey: null, defaultTheme: 'dark' }),
  );
  disposeOuter();
  expect(button.getAttribute('aria-pressed')).toBe('true');
  button.click();
  expect(inner.getAttribute('data-oj-theme')).toBe('light');
  disposeInner();
  expect(button.outerHTML).toBe(original);
});

it('restores generated button attributes and listeners on owned cleanup while retaining the selected theme', () => {
  const root = mount();
  const original = root.innerHTML;
  const dispose = own(initTheme(root, { storageKey: null }));
  const repeat = initTheme(root, { storageKey: null, defaultTheme: 'dark' });
  repeat();
  root.querySelector('button').click();
  expect(root.getAttribute('data-oj-theme')).toBe('dark');
  dispose();
  dispose();
  expect(root.innerHTML).toBe(original);
  root.querySelector('button').click();
  preference(false);
  expect(root.getAttribute('data-oj-theme')).toBe('dark');
  own(initTheme(root, { storageKey: null, defaultTheme: 'light' }));
  expect(root.querySelector('button').getAttribute('aria-pressed')).toBe(
    'false',
  );
});

it('enhances added toggles and leaves disabled/non-button declarations inactive', async () => {
  const root = mount(
    `${toggleMarkup}<button disabled data-oj-theme-toggle>Disabled</button><a data-oj-theme-toggle href="#theme">Link</a>`,
  );
  own(initTheme(root, { storageKey: null, defaultTheme: 'dark' }));
  root.querySelector('button:disabled').click();
  root.querySelector('a').click();
  expect(root.getAttribute('data-oj-theme')).toBe('dark');
  const added = document.createElement('button');
  added.setAttribute('data-oj-theme-toggle', '');
  root.append(added);
  await Promise.resolve();
  expect(added.getAttribute('aria-pressed')).toBe('true');
  added.click();
  expect(root.getAttribute('data-oj-theme')).toBe('light');
});

it('releases generated button attributes as soon as its declarative toggle is removed', async () => {
  const root = mount('<button data-oj-theme-toggle>Theme</button>');
  const button = root.querySelector('button');
  own(initTheme(root, { storageKey: null, defaultTheme: 'dark' }));
  expect(button.getAttribute('aria-pressed')).toBe('true');
  button.removeAttribute('data-oj-theme-toggle');
  await Promise.resolve();
  expect(button.hasAttribute('aria-pressed')).toBe(false);
  expect(button.hasAttribute('aria-label')).toBe(false);
  expect(button.hasAttribute('type')).toBe(false);
  button.click();
  expect(root.getAttribute('data-oj-theme')).toBe('dark');
  button.setAttribute('data-oj-theme-toggle', '');
  await Promise.resolve();
  expect(button.getAttribute('aria-pressed')).toBe('true');
});

it('synchronizes sibling controllers sharing a key locally, even with blocked persistence, and releases disposed peers', () => {
  const first = mount();
  const second = mount();
  const isolated = mount();
  const otherKey = mount();
  own(initTheme(first));
  const disposeSecond = own(initTheme(second));
  own(initTheme(isolated, { storageKey: null }));
  own(initTheme(otherKey, { storageKey: 'another-theme' }));
  const events = vi.fn();
  second.addEventListener('oj:themechange', events);
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  first.querySelector('button').click();
  expect(first.getAttribute('data-oj-theme')).toBe('dark');
  expect(second.getAttribute('data-oj-theme')).toBe('dark');
  expect(second.querySelector('button').getAttribute('aria-pressed')).toBe(
    'true',
  );
  expect(events).toHaveBeenCalledTimes(1);
  expect(events.mock.calls[0][0].detail).toEqual({
    theme: 'dark',
    source: 'toggle',
  });
  expect(isolated.getAttribute('data-oj-theme')).toBe('light');
  expect(otherKey.getAttribute('data-oj-theme')).toBe('light');
  preference(true);
  preference(false);
  expect(second.getAttribute('data-oj-theme')).toBe('dark');
  disposeSecond();
  first.querySelector('button').click();
  expect(first.getAttribute('data-oj-theme')).toBe('light');
  expect(second.getAttribute('data-oj-theme')).toBe('dark');
  expect(events).toHaveBeenCalledTimes(1);
});

it('keeps initOJ independent and supports safe imports/application without browser globals', async () => {
  const root = mount();
  root.setAttribute('data-oj-theme', 'light');
  own(initOJ(root));
  expect(root.getAttribute('data-oj-theme')).toBe('light');
  expect(root.querySelector('button').hasAttribute('aria-pressed')).toBe(false);
  vi.stubGlobal('document', undefined);
  vi.stubGlobal('window', undefined);
  const runtime = await import('../src/js/theme.js');
  expect(runtime.applyTheme()).toBe('dark');
  expect(() => runtime.initTheme()()).not.toThrow();
});
