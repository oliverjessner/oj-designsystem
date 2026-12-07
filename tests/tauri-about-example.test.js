import { afterEach, expect, it, vi } from 'vitest';
import {
  ABOUT_APPEARANCE,
  ABOUT_READY,
  ABOUT_REQUEST_READY,
  createAboutWindowManager,
} from '../examples/tauri-about/window-manager.js';
import {
  aboutUrl,
  applyAppearance,
  readAppearance,
  validateAppearance,
} from '../examples/tauri-about/appearance.js';

const disposals = [];
afterEach(() => {
  for (const dispose of disposals.splice(0)) dispose();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.documentElement.removeAttribute('data-oj-theme');
  document.documentElement.removeAttribute('style');
});

function fixture(existing = null) {
  let appearance = { theme: 'dark', accent: '#5AF4D4' };
  const listeners = new Map();
  const created = [];
  const order = [];
  const off = [];
  let onCreate = () => {};
  const makeWindow = (label = 'oj-about') => ({
    label,
    handlers: new Map(),
    once(event, callback) {
      this.handlers.set(event, callback);
      const stop = vi.fn(() => this.handlers.delete(event));
      off.push(stop);
      return Promise.resolve(stop);
    },
    unminimize: vi.fn(async () => order.push('unminimize')),
    show: vi.fn(async () => order.push('show')),
    setFocus: vi.fn(async () => order.push('focus')),
    close: vi.fn(async () => order.push('close')),
  });
  const present = existing ? makeWindow() : null;
  const WebviewWindow = vi.fn(function (label, options) {
    const window = makeWindow(label);
    created.push({ window, options });
    onCreate(window);
    return window;
  });
  WebviewWindow.getByLabel = vi.fn(async () => present);
  const listen = vi.fn(async (event, callback) => {
    listeners.set(event, callback);
    const stop = vi.fn(() => listeners.delete(event));
    off.push(stop);
    return stop;
  });
  const emitTo = vi.fn(async (_label, event) => {
    order.push(event);
    if (event === ABOUT_REQUEST_READY && present)
      listeners.get(ABOUT_READY)?.({ payload: { label: 'oj-about' } });
  });
  const manager = createAboutWindowManager({
    WebviewWindow,
    listen,
    emitTo,
    getAppearance: () => ({ ...appearance }),
    timeout: 500,
  });
  disposals.push(manager.dispose);
  return {
    manager,
    WebviewWindow,
    listen,
    created,
    order,
    emitTo,
    listeners,
    off,
    present,
    setAppearance(value) {
      appearance = value;
    },
    onCreate(callback) {
      onCreate = callback;
    },
    ready(error) {
      listeners.get(ABOUT_READY)?.({
        payload: { label: 'oj-about', ...(error ? { error } : {}) },
      });
    },
  };
}

it('coalesces rapid open calls and waits for native creation and frontend readiness before showing', async () => {
  const state = fixture();
  const first = state.manager.open();
  const second = state.manager.open();
  expect(second).toBe(first);
  await vi.waitFor(() => expect(state.created).toHaveLength(1));
  const { window, options } = state.created[0];
  expect(state.WebviewWindow.getByLabel).toHaveBeenCalledTimes(1);
  expect(options).toMatchObject({ width: 420, height: 460, visible: false });
  const query = new URL(options.url, 'https://tauri.localhost/').searchParams;
  expect(query.get('oj-theme')).toBe('dark');
  expect(query.get('oj-accent')).toBe('#5AF4D4');
  expect(window.show).not.toHaveBeenCalled();
  state.ready();
  await Promise.resolve();
  expect(window.show).not.toHaveBeenCalled();
  state.setAppearance({ theme: 'light', accent: '#007D68' });
  window.handlers.get('tauri://created')({ payload: null });
  expect(await first).toBe(window);
  expect(state.emitTo).toHaveBeenCalledWith('oj-about', ABOUT_APPEARANCE, {
    theme: 'light',
    accent: '#007D68',
  });
  expect(state.order.slice(-3)).toEqual(['unminimize', 'show', 'focus']);
  expect(state.listeners.size).toBe(0);
  expect(state.off.every((stop) => stop.mock.calls.length === 1)).toBe(true);
});

it('updates, restores and focuses an existing About window without constructing another', async () => {
  const state = fixture(true);
  state.setAppearance({ theme: 'light', accent: 'rgb(77, 141, 255)' });
  expect(await state.manager.open()).toBe(state.present);
  expect(state.WebviewWindow).not.toHaveBeenCalled();
  expect(state.emitTo).toHaveBeenCalledWith('oj-about', ABOUT_APPEARANCE, {
    theme: 'light',
    accent: 'rgb(77, 141, 255)',
  });
  expect(state.order).toEqual([
    ABOUT_REQUEST_READY,
    ABOUT_APPEARANCE,
    'unminimize',
    'show',
    'focus',
  ]);
  state.setAppearance({ theme: 'dark', accent: '#22C55E' });
  await state.manager.open();
  expect(state.WebviewWindow.getByLabel).toHaveBeenCalledTimes(2);
  expect(state.emitTo).toHaveBeenLastCalledWith('oj-about', ABOUT_APPEARANCE, {
    theme: 'dark',
    accent: '#22C55E',
  });
});

it('propagates native creation failures, releases listeners and allows a retry', async () => {
  const state = fixture();
  const first = state.manager.open();
  const failure = expect(first).rejects.toThrow('creation denied');
  await vi.waitFor(() => expect(state.created).toHaveLength(1));
  state.created[0].window.handlers.get('tauri://error')({
    payload: 'creation denied',
  });
  await failure;
  expect(state.listeners.size).toBe(0);
  expect(state.created[0].window.show).not.toHaveBeenCalled();
  expect(state.created[0].window.close).toHaveBeenCalledTimes(1);
  const retry = state.manager.open();
  await vi.waitFor(() => expect(state.created).toHaveLength(2));
  state.created[1].window.handlers.get('tauri://created')({ payload: null });
  state.ready();
  expect(await retry).toBe(state.created[1].window);
});

it('rejects readiness/metadata errors rather than showing an incomplete page', async () => {
  const state = fixture();
  const operation = state.manager.open();
  const failure = expect(operation).rejects.toThrow('metadata denied');
  await vi.waitFor(() => expect(state.created).toHaveLength(1));
  state.created[0].window.handlers.get('tauri://created')({ payload: null });
  state.ready('metadata denied');
  await failure;
  expect(state.listeners.size).toBe(0);
  expect(state.created[0].window.show).not.toHaveBeenCalled();
  expect(state.created[0].window.close).toHaveBeenCalledTimes(1);
});

it('bounds a missing readiness event and clears the pending operation for retry', async () => {
  vi.useFakeTimers();
  const state = fixture();
  const operation = state.manager.open();
  const failure = expect(operation).rejects.toThrow('did not become ready');
  await vi.advanceTimersByTimeAsync(0);
  state.created[0].window.handlers.get('tauri://created')({ payload: null });
  await vi.advanceTimersByTimeAsync(501);
  await failure;
  expect(state.listeners.size).toBe(0);
  expect(state.created[0].window.show).not.toHaveBeenCalled();
  const retry = state.manager.open();
  const cancelled = expect(retry).rejects.toThrow('cancelled');
  await vi.advanceTimersByTimeAsync(0);
  state.manager.dispose();
  await cancelled;
  expect(state.listeners.size).toBe(0);
  await expect(state.manager.open()).rejects.toThrow('disposed');
});

it('validates appearance, preserves the exact computed accent and encodes it without HTML', () => {
  const supports = vi.fn((_property, value) =>
    ['color(srgb 0.1 0.2 0.3)', '#007D68'].includes(value),
  );
  vi.stubGlobal('CSS', { supports });
  const root = document.documentElement;
  root.setAttribute('data-oj-theme', 'light');
  root.style.setProperty('--oj-accent', 'color(srgb 0.1 0.2 0.3)');
  const appearance = readAppearance(root);
  expect(appearance).toEqual({
    theme: 'light',
    accent: 'color(srgb 0.1 0.2 0.3)',
  });
  const query = new URL(aboutUrl('about.html', appearance), 'https://local/')
    .searchParams;
  expect(query.get('oj-accent')).toBe(appearance.accent);
  applyAppearance({ theme: 'dark', accent: '#007D68' }, root);
  expect(root.getAttribute('data-oj-theme')).toBe('dark');
  expect(root.style.getPropertyValue('--oj-accent')).toBe('#007D68');
  expect(() =>
    validateAppearance({ theme: 'invalid', accent: '#007D68' }),
  ).toThrow();
  expect(() =>
    applyAppearance({ theme: 'light', accent: 'url(javascript:bad)' }),
  ).toThrow();
  expect(root.getAttribute('data-oj-theme')).toBe('dark');
});

it('registers creation listeners synchronously and releases a synchronous registration failure', async () => {
  const state = fixture();
  state.listen.mockImplementationOnce(() => {
    throw new Error('registration denied');
  });
  await expect(state.manager.open()).rejects.toThrow('registration denied');
  expect(state.created).toHaveLength(0);
  state.onCreate((window) => {
    queueMicrotask(() => {
      window.handlers.get('tauri://created')?.({ payload: null });
      state.ready();
    });
  });
  expect(await state.manager.open()).toBe(state.created[0].window);
  expect(state.listeners.size).toBe(0);
});

it('preserves an existing window on focus failure and permits a later successful reuse', async () => {
  const state = fixture(true);
  state.present.setFocus.mockRejectedValueOnce(new Error('focus denied'));
  await expect(state.manager.open()).rejects.toThrow('focus denied');
  expect(state.present.close).not.toHaveBeenCalled();
  expect(state.listeners.size).toBe(0);
  expect(await state.manager.open()).toBe(state.present);
  expect(state.present.setFocus).toHaveBeenCalledTimes(2);
});
