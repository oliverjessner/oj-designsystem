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
  const preference =
    validTheme(stored) || stored === 'system' ? stored : config.defaultTheme;
  if (preference !== 'system')
    return { theme: preference, followsSystem: false };
  const query = mediaQuery(root);
  return {
    theme: query && !query.matches ? 'light' : 'dark',
    followsSystem: true,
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
    subscribers: new Set(),
    get preference() {
      return current.followsSystem ? 'system' : current.theme;
    },
    accept(next, source) {
      current = next;
      apply(target, next.theme, source);
      sync();
      for (const update of this.subscribers) update(this.preference);
    },
    choose(preference) {
      let saved = true;
      if (config.storageKey !== null) {
        try {
          if (preference === 'system' && config.defaultTheme === 'system')
            window.localStorage.removeItem(config.storageKey);
          else window.localStorage.setItem(config.storageKey, preference);
        } catch {
          saved = false;
        }
      }
      const next = selection(target, config, preference);
      this.accept(next, 'toggle');
      // Storage events only reach other documents. Keep local scopes in
      // sync even when the preference cannot be persisted.
      for (const peer of peers ?? [])
        if (peer !== this) peer.accept(next, 'toggle');
      return saved;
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
      instance.choose(theme);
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

// Internal binding for settings. Observe the preference even when changing
// between System and a fixed scheme doesn't change the resolved color.
export function connectTheme(root, options, update) {
  const target = themeRoot(root);
  let instance = instances.get(target);
  if (!instance) {
    const cleanup = initTheme(target, options);
    instance = instances.get(target);
    instance.releaseSettingsTheme = cleanup;
  }
  instance.subscribers.add(update);
  update(instance.preference);
  return {
    choose: (value) => instance.choose(value),
    dispose() {
      instance.subscribers.delete(update);
      if (!instance.subscribers.size) instance.releaseSettingsTheme?.();
    },
  };
}
