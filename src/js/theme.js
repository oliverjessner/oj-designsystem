import {
  cleanupAll,
  disabled,
  emit,
  find,
  listen,
  rememberAttributes,
} from './internal.js';

export const DEFAULT_THEME_STORAGE_KEY = 'oj-theme';
const instances = new WeakMap();
const controls = new WeakMap();
const peerGroups = new WeakMap();
const selector = 'button[data-oj-theme-toggle]';
const validTheme = (value) => value === 'light' || value === 'dark';

function themeRoot(root) {
  const target = root ?? globalThis.document;
  if (target?.nodeType === 9) return target.documentElement;
  return target?.setAttribute ? target : undefined;
}

function configuration(options) {
  return {
    storageKey:
      options?.storageKey === null
        ? null
        : (options?.storageKey ?? DEFAULT_THEME_STORAGE_KEY),
    defaultTheme: validTheme(options?.defaultTheme)
      ? options.defaultTheme
      : 'system',
  };
}

function mediaQuery(root) {
  return root?.ownerDocument?.defaultView?.matchMedia?.(
    '(prefers-color-scheme: dark)',
  );
}

function storedTheme(root, key) {
  if (key === null) return null;
  try {
    return root?.ownerDocument?.defaultView?.localStorage.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function selection(
  root,
  config,
  stored = storedTheme(root, config.storageKey),
) {
  if (validTheme(stored)) return { theme: stored, followsSystem: false };
  const query = mediaQuery(root);
  return {
    theme:
      config.defaultTheme === 'system'
        ? query
          ? query.matches
            ? 'dark'
            : 'light'
          : 'dark'
        : config.defaultTheme,
    followsSystem: config.defaultTheme === 'system',
  };
}

function apply(root, theme, source) {
  if (!root || root.getAttribute('data-oj-theme') === theme) return;
  root.setAttribute('data-oj-theme', theme);
  emit(root, 'oj:themechange', { theme, source });
}

/** Resolve and apply a saved/default/system theme synchronously, before paint. */
export function applyTheme(root, options) {
  const target = themeRoot(root);
  const next = selection(target, configuration(options));
  const instance = target && instances.get(target);
  if (instance) instance.accept(next, 'init');
  else apply(target, next.theme, 'init');
  return next.theme;
}

/** Apply a theme and enhance native declarative toggles in this explicit scope. */
export function initTheme(root, options) {
  const target = themeRoot(root);
  if (!target || instances.has(target)) return () => {};
  const config = configuration(options);
  const document = target.ownerDocument;
  const window = document.defaultView;
  const query = mediaQuery(target);
  const cleanup = [];
  let disposed = false;
  let current;
  let mutations;

  function owns(button) {
    for (
      let node = button;
      node && node !== target;
      node = node.parentElement
    ) {
      if (instances.has(node) || node.hasAttribute('data-oj-theme'))
        return false;
    }
    return button === target || target.contains(button);
  }

  const instance = {
    buttons: new Set(),
    accept(next, source) {
      current = next;
      apply(target, next.theme, source);
      sync();
    },
  };

  function sync() {
    if (disposed) return;
    for (const button of instance.buttons) {
      if (button.matches(selector) && owns(button)) continue;
      const record = controls.get(button);
      if (record?.owner === instance) {
        record.restore();
        controls.delete(button);
      }
      instance.buttons.delete(button);
    }
    const theme = target.getAttribute('data-oj-theme');
    for (const button of find(target, selector).filter(owns)) {
      let record = controls.get(button);
      if (!record) {
        record = {
          restore: rememberAttributes(button, [
            'aria-pressed',
            'aria-label',
            'type',
          ]),
          owner: instance,
        };
        controls.set(button, record);
      } else if (record.owner !== instance) {
        record.owner.buttons.delete(button);
        record.owner = instance;
      }
      instance.buttons.add(button);
      if (!button.hasAttribute('type')) button.type = 'button';
      if (!button.hasAttribute('aria-label'))
        button.setAttribute('aria-label', 'Dark theme');
      button.setAttribute('aria-pressed', String(theme === 'dark'));
    }
  }

  instances.set(target, instance);
  let peers;
  if (config.storageKey !== null) {
    let groups = peerGroups.get(window);
    if (!groups) {
      groups = new Map();
      peerGroups.set(window, groups);
    }
    peers = groups.get(config.storageKey);
    if (!peers) {
      peers = new Set();
      groups.set(config.storageKey, peers);
    }
    peers.add(instance);
    cleanup.push(() => {
      peers.delete(instance);
      if (!peers.size) groups.delete(config.storageKey);
      if (!groups.size) peerGroups.delete(window);
    });
  }
  instance.accept(selection(target, config), 'init');
  listen(
    target,
    'click',
    (event) => {
      const button = event.target.closest?.(selector);
      if (!button || !owns(button) || disabled(button)) return;
      event.preventDefault();
      const theme =
        target.getAttribute('data-oj-theme') === 'dark' ? 'light' : 'dark';
      if (config.storageKey !== null) {
        try {
          window.localStorage.setItem(config.storageKey, theme);
        } catch {
          // A blocked/quota-limited store must not prevent a usable theme toggle.
        }
      }
      const next = { theme, followsSystem: false };
      instance.accept(next, 'toggle');
      // Storage events reach other documents, not controllers in this window.
      // Broadcast the explicit choice even when persistence is unavailable.
      for (const peer of peers ?? [])
        if (peer !== instance) peer.accept(next, 'toggle');
    },
    cleanup,
  );

  const systemChanged = () => {
    if (current.followsSystem)
      instance.accept(
        { theme: query.matches ? 'dark' : 'light', followsSystem: true },
        'system',
      );
  };
  if (query?.addEventListener) listen(query, 'change', systemChanged, cleanup);
  else if (query?.addListener) {
    query.addListener(systemChanged);
    cleanup.push(() => query.removeListener(systemChanged));
  }
  if (config.storageKey !== null) {
    listen(
      window,
      'storage',
      (event) => {
        if (event.key !== config.storageKey && event.key !== null) return;
        let storage;
        try {
          storage = window.localStorage;
        } catch {
          /* Storage can be blocked. */
        }
        if (event.storageArea && storage && event.storageArea !== storage)
          return;
        instance.accept(
          selection(target, config, event.key === null ? null : event.newValue),
          'storage',
        );
      },
      cleanup,
    );
  }
  if (window.MutationObserver) {
    mutations = new window.MutationObserver(sync);
    mutations.observe(target, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-oj-theme', 'data-oj-theme-toggle'],
    });
  }
  cleanup.push(() => {
    disposed = true;
    mutations?.disconnect();
    instances.delete(target);
    for (const button of instance.buttons) {
      const record = controls.get(button);
      if (record?.owner !== instance) continue;
      record.restore();
      controls.delete(button);
    }
  });
  return cleanupAll(cleanup);
}
