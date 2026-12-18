import {
  cleanupAll,
  disabled,
  emit,
  initialize,
  listen,
  rememberAttributes,
  uniqueId,
} from './internal.js';
import { setupTooltip } from './tooltip.js';

const instances = new WeakMap();
const setters = new WeakMap();
const selector = '[data-oj-sidebar]';

function initialState(sidebar, key) {
  if (key) {
    try {
      const value = sidebar.ownerDocument.defaultView.localStorage.getItem(key);
      if (value === 'true' || value === 'false') return value === 'true';
    } catch {
      // Storage can be blocked in embedded views.
    }
  }
  return ['', 'true'].includes(sidebar.dataset.ojCollapsed);
}

function compactLabel(link) {
  // Read the current translations and visible counters each time the tip opens.
  return (
    link.getAttribute('aria-label') ||
    [
      ...link.querySelectorAll(
        ':scope > span:not([hidden], [aria-hidden="true"], .oj-sidebar-collapse-label)',
      ),
    ]
      .map((span) => span.textContent.trim())
      .filter(Boolean)
      .join(' ') ||
    link.querySelector('img')?.alt
  );
}

function setup(sidebar, options) {
  const owned = (query) =>
    [...sidebar.querySelectorAll(query)].filter(
      (node) => node.closest(selector) === sidebar,
    );
  const [nav] = owned('.oj-sidebar-nav');
  if (!nav) return null;
  const toggles = owned('button[data-oj-sidebar-toggle]');
  const key =
    options.storageKey === undefined
      ? sidebar.dataset.ojSidebarStorageKey
      : options.storageKey;
  const cleanup = [rememberAttributes(sidebar, ['data-oj-collapsed'])];
  if (toggles.length && !nav.id) {
    cleanup.push(rememberAttributes(nav, ['id']));
    nav.id = uniqueId(sidebar.ownerDocument, 'sidebar-nav');
  }

  let collapsed = initialState(sidebar, key);
  let clearTips;
  function render() {
    clearTips?.();
    clearTips = undefined;
    sidebar.dataset.ojCollapsed = String(collapsed);
    for (const toggle of toggles) {
      toggle.setAttribute('aria-expanded', String(!collapsed));
    }
    if (collapsed) {
      const links = owned(
        ':is(.oj-nav-link, .oj-sidebar-brand):not([data-oj-tooltip])',
      );
      clearTips = cleanupAll(
        links
          .map((link) =>
            setupTooltip(link, {
              label: () => compactLabel(link),
              mount: sidebar,
            }),
          )
          .filter(Boolean),
      );
    }
  }

  function setCollapsed(value) {
    if (typeof value !== 'boolean' || value === collapsed) return false;
    collapsed = value;
    render();
    if (key) {
      try {
        sidebar.ownerDocument.defaultView.localStorage.setItem(
          key,
          String(value),
        );
      } catch {
        // A failed save must not interfere with the current UI.
      }
    }
    emit(sidebar, 'oj:sidebarchange', { collapsed });
    return true;
  }

  function preventDisabled(event) {
    const link = event.target.closest('.oj-nav-link, [data-oj-sidebar-toggle]');
    if (link?.closest(selector) === sidebar && disabled(link)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }
  listen(sidebar, 'click', preventDisabled, cleanup, true);
  listen(sidebar, 'auxclick', preventDisabled, cleanup, true);
  for (const toggle of toggles) {
    cleanup.push(
      rememberAttributes(toggle, ['aria-controls', 'aria-expanded']),
    );
    if (!toggle.hasAttribute('aria-controls'))
      toggle.setAttribute('aria-controls', nav.id);
    listen(
      toggle,
      'click',
      (event) => {
        event.preventDefault();
        setCollapsed(!collapsed);
      },
      cleanup,
    );
  }
  render();
  setters.set(sidebar, setCollapsed);
  cleanup.push(() => {
    setters.delete(sidebar);
    clearTips?.();
  });
  return cleanupAll(cleanup);
}

export function initSidebars(root, options = {}) {
  return initialize(root, selector, instances, (sidebar) =>
    setup(sidebar, options),
  );
}

export function setSidebarCollapsed(sidebar, collapsed) {
  return setters.get(sidebar)?.(collapsed) ?? false;
}
