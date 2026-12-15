import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  applyTheme,
  createAppSettings,
  initOJ,
  initTheme,
} from '../src/js/index.js';

const identity = { appName: 'Local Tool', logo: '/logo.png' };
const cleanup = [];
let media;
function mount(config = {}) {
  const view = createAppSettings({ ...identity, ...config });
  cleanup.push(view.dispose);
  const scope = config.root ?? document;
  (scope.body ?? scope).append(view.node);
  return view;
}
const radio = (view, value) =>
  view.node.querySelector(`input[value="${value}"]`);
const choose = (view, value) => radio(view, value).click();
const html = document.documentElement;

beforeEach(() => {
  localStorage.clear();
  media = new EventTarget();
  media.matches = false;
  vi.stubGlobal('matchMedia', () => media);
});
afterEach(() => {
  while (cleanup.length) cleanup.pop()();
  document.body.replaceChildren();
  html.removeAttribute('data-oj-theme');
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('needs only a name and a logo, omits absent metadata and uses literal text', () => {
  const appName = '<strong>App</strong>';
  const settings = createAppSettings({ ...identity, appName });
  cleanup.push(settings.dispose);
  const { node } = settings;
  expect(node.isConnected).toBe(false);
  expect(node.querySelector('img').getAttribute('src')).toBe(identity.logo);
  expect(node.querySelector('img').alt).toBe('');
  expect(node.querySelector('strong, .oj-caption')).toBeNull();
  expect(node.querySelector('button').textContent).toBe('About ' + appName);
  expect(node.querySelectorAll('[role="radiogroup"]')).toHaveLength(2);
  expect(radio(settings, 'system').checked).toBe(true);
  expect(settings.language()).toBe('en');
  for (const bad of [
    { appName: ' ' },
    { logo: null },
    { version: 3 },
    { onAbout: true },
    { defaultLanguage: 'fr' },
  ])
    expect(() => createAppSettings({ ...identity, ...bad })).toThrow(TypeError);
});

it('tracks fixed and system preference separately from the rendered scheme, including peers', () => {
  const scope = document.createElement('section');
  document.body.append(scope);
  cleanup.push(initTheme(scope));
  const view = mount();
  choose(view, 'light');
  expect(localStorage.getItem('oj-theme')).toBe('light');
  expect(radio(view, 'light').checked).toBe(true);
  media.matches = true;
  media.dispatchEvent(new Event('change'));
  expect(html.dataset.ojTheme).toBe('light');
  choose(view, 'system');
  expect(localStorage.getItem('oj-theme')).toBeNull();
  expect(html.dataset.ojTheme).toBe('dark');
  expect(scope.dataset.ojTheme).toBe('dark');
  media.matches = false;
  media.dispatchEvent(new Event('change'));
  expect(html.dataset.ojTheme).toBe('light');
  expect(scope.dataset.ojTheme).toBe('light');
  expect(radio(view, 'system').checked).toBe(true);
  window.dispatchEvent(
    new StorageEvent('storage', { key: 'oj-theme', newValue: 'light' }),
  );
  expect(radio(view, 'light').checked).toBe(true);
  applyTheme(document, { storageKey: null, defaultTheme: 'dark' });
  expect(radio(view, 'dark').checked).toBe(true);
});

it('shares an existing controller with header toggles and leaves ownership with the app', () => {
  const button = document.createElement('button');
  button.dataset.ojThemeToggle = '';
  document.body.append(button);
  cleanup.push(
    initTheme(document, { storageKey: 'existing', defaultTheme: 'dark' }),
  );
  const view = mount();
  initOJ(view.node)();
  expect(radio(view, 'dark').checked).toBe(true);
  button.click();
  expect(radio(view, 'light').checked).toBe(true);
  choose(view, 'system');
  expect(localStorage.getItem('existing')).toBe('system');
  expect(
    applyTheme(document, { storageKey: 'existing', defaultTheme: 'dark' }),
  ).toBe('light');
  choose(view, 'dark');
  expect(button.getAttribute('aria-pressed')).toBe('true');
  view.dispose();
  button.click();
  expect(html.dataset.ojTheme).toBe('light');
  expect(radio(view, 'dark').checked).toBe(true);
  expect(localStorage.getItem('oj-theme')).toBeNull();
});

it('keeps scopes and radio names independent and releases a shared controller with the last view', () => {
  const root = document.createElement('div');
  document.body.append(root);
  const options = {
    root,
    theme: { storageKey: null },
    languageStorageKey: null,
  };
  const first = mount(options);
  const second = mount(options);
  const outer = mount();
  choose(first, 'dark');
  expect(radio(second, 'dark').checked).toBe(true);
  expect(radio(first, 'dark').checked).toBe(true);
  expect(radio(outer, 'system').checked).toBe(true);
  choose(first, 'de');
  expect(radio(second, 'en').checked).toBe(true);
  first.dispose();
  choose(second, 'system');
  media.matches = true;
  media.dispatchEvent(new Event('change'));
  expect(root.dataset.ojTheme).toBe('dark');
  second.dispose();
  media.matches = false;
  media.dispatchEvent(new Event('change'));
  expect(root.dataset.ojTheme).toBe('dark');
  expect(html.dataset.ojTheme).toBe('light');
  expect(localStorage.length).toBe(0);
});

it('restores scoped preferences and updates copy in place without touching host text or lang', () => {
  const root = document.createElement('div');
  root.lang = 'de-AT';
  document.body.append(root);
  const onAbout = vi.fn();
  const options = {
    root,
    version: '<i>1</i>',
    onAbout,
    languageStorageKey: 'tool-language',
    theme: { storageKey: 'tool-theme' },
  };
  const view = mount(options);
  const changes = vi.fn();
  root.addEventListener('oj:languagechange', changes);
  const trigger = view.node.querySelector('button');
  expect(view.node.querySelector('.oj-caption').textContent).toBe('<i>1</i>');
  expect(trigger.textContent).toBe('Über Local Tool');
  trigger.click();
  expect(onAbout).toHaveBeenCalledExactlyOnceWith(trigger);
  expect(view.node.querySelector('dialog')).toBeNull();
  choose(view, 'dark');
  choose(view, 'en');
  expect(changes.mock.calls[0][0].detail).toEqual({ language: 'en' });
  expect(view.node.lang).toBe('en');
  expect(root.lang).toBe('de-AT');
  expect(trigger.textContent).toBe('About Local Tool');
  expect(localStorage.getItem('tool-language')).toBe('en');
  view.dispose();
  view.dispose();
  trigger.click();
  choose(view, 'de');
  expect(onAbout).toHaveBeenCalledTimes(1);
  expect(changes).toHaveBeenCalledTimes(1);
  const restored = mount(options);
  expect(restored.language()).toBe('en');
  expect(radio(restored, 'dark').checked).toBe(true);
});

it('keeps both controls usable and the warning visible until each failed save recovers', () => {
  const fail = () => {
    throw new Error('blocked');
  };
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(fail);
  const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(fail);
  const view = mount();
  const warning = view.node.querySelector('[role="status"]');
  choose(view, 'dark');
  choose(view, 'de');
  expect(html.dataset.ojTheme).toBe('dark');
  expect(view.node.lang).toBe('de');
  expect(warning.hidden).toBe(false);
  write.mockRestore();
  choose(view, 'light');
  expect(warning.hidden).toBe(false);
  choose(view, 'en');
  expect(warning.hidden).toBe(true);
});
