import { initDropdowns } from './dropdown.js';
import {
  cleanupAll,
  initialize,
  listen,
  rememberAttributes,
  safeFocus,
} from './internal.js';

const instances = new WeakMap();
const linkSelector = 'a.oj-nav-link';

function setup(header) {
  const own = (element) => element.closest('[data-oj-app-header]') === header;
  const find = (selector) => [...header.querySelectorAll(selector)].find(own);
  const links = find('[data-oj-app-header-links]');
  const more = find('.oj-app-header-more[data-oj-dropdown]');
  const navigation = find('.oj-app-header-nav');
  const trigger = more?.querySelector('[data-oj-dropdown-trigger]');
  const menu = more?.querySelector('[data-oj-dropdown-menu]');
  if (!links || !more || !navigation || !trigger || !menu) return null;

  const document = header.ownerDocument;
  const window = document.defaultView;
  const records = new Map();
  const cleanup = [
    rememberAttributes(header, ['data-oj-app-header-ready']),
    rememberAttributes(links, ['hidden']),
    rememberAttributes(more, ['hidden']),
  ];
  const disposeDropdown = initDropdowns(more);
  let disposed = false;
  let frame;
  let observer;
  let mutations;

  const activeElement = () =>
    header.getRootNode().activeElement ?? document.activeElement;
  const closeMenu = () => {
    if (trigger.getAttribute('aria-expanded') === 'true') trigger.click();
  };
  const observeMutations = () =>
    mutations?.observe(header, {
      childList: true,
      characterData: true,
      subtree: true,
    });

  function collect() {
    for (const [item, record] of records) {
      if (item.parentElement === links || item.parentElement === menu) continue;
      record.marker.remove();
      record.restore();
      records.delete(item);
    }
    for (const item of [...links.children]) {
      if (!item.matches(linkSelector) || records.has(item)) continue;
      const marker = document.createComment('oj-app-header-link');
      item.before(marker);
      records.set(item, {
        marker,
        restore: rememberAttributes(item, ['role', 'tabindex']),
      });
    }
    const order = new Map(
      [...links.childNodes].map((node, index) => [node, index]),
    );
    return [...records].sort(
      (a, b) => order.get(a[1].marker) - order.get(b[1].marker),
    );
  }

  function layout() {
    if (disposed) return;
    mutations?.disconnect();
    try {
      const entries = collect();
      const active = activeElement();
      const focused = entries.find(
        ([item]) => item === active || item.contains(active),
      )?.[0];
      const wasOpen = trigger.getAttribute('aria-expanded') === 'true';
      closeMenu();
      links.hidden = false;
      for (const [item, record] of entries) {
        record.marker.after(item);
        record.restore();
      }
      more.hidden = false;
      const available = navigation.getBoundingClientRect().width;
      if (available <= 0) {
        more.hidden = true;
        return;
      }
      const gap = (element) =>
        parseFloat(window.getComputedStyle(element).columnGap) || 0;
      const visible = entries.filter(
        ([item]) =>
          !item.hidden && window.getComputedStyle(item).display !== 'none',
      );
      const widths = visible.map(
        ([item]) => item.getBoundingClientRect().width,
      );
      const total =
        widths.reduce((sum, width) => sum + width, 0) +
        gap(links) * Math.max(0, widths.length - 1);
      let count = visible.length;
      if (total > available + 0.5) {
        const limit = Math.max(
          0,
          available - more.getBoundingClientRect().width - gap(navigation),
        );
        let used = 0;
        count = 0;
        for (const width of widths) {
          const next = used + (count ? gap(links) : 0) + width;
          if (next > limit + 0.5) break;
          used = next;
          count += 1;
        }
      }
      const overflow = visible.slice(count).map(([item]) => item);
      for (const item of overflow) {
        item.setAttribute('role', 'menuitem');
        item.tabIndex = -1;
        menu.append(item);
      }
      more.hidden = overflow.length === 0;
      links.hidden = count === 0;
      if (focused && overflow.includes(focused)) {
        if (wasOpen) {
          trigger.click();
          safeFocus(active);
        } else safeFocus(trigger);
      } else if (focused) safeFocus(active);
      else if (active === trigger && more.hidden)
        safeFocus(visible.at(-1)?.[0] ?? find('.oj-app-header-brand'));
    } finally {
      observeMutations();
    }
  }

  function schedule() {
    if (disposed || frame !== undefined) return;
    frame = window.requestAnimationFrame(() => {
      frame = undefined;
      layout();
    });
  }

  header.setAttribute('data-oj-app-header-ready', '');
  layout();
  listen(window, 'resize', schedule, cleanup);
  if (window.ResizeObserver) {
    observer = new window.ResizeObserver(schedule);
    for (const element of [
      header,
      navigation,
      find('.oj-app-header-brand'),
      find('.oj-app-header-actions'),
    ])
      if (element) observer.observe(element);
  }
  if (window.MutationObserver) {
    mutations = new window.MutationObserver(schedule);
    observeMutations();
  }
  document.fonts?.ready.then(schedule);
  if (document.fonts?.addEventListener)
    listen(document.fonts, 'loadingdone', schedule, cleanup);

  cleanup.push(() => {
    disposed = true;
    if (frame !== undefined) window.cancelAnimationFrame(frame);
    observer?.disconnect();
    mutations?.disconnect();
    const active = activeElement();
    const focused = [...records.keys()].find(
      (item) => item === active || item.contains(active),
    );
    closeMenu();
    disposeDropdown();
    for (const [item, record] of records) {
      if (item.parentElement === links || item.parentElement === menu)
        record.marker.replaceWith(item);
      else record.marker.remove();
      record.restore();
    }
    if (focused) safeFocus(active);
    else if (active === trigger)
      safeFocus([...records.keys()].at(-1) ?? find('.oj-app-header-brand'));
  });
  return cleanupAll(cleanup);
}

/** Fit app navigation into its header while retaining an accessible overflow menu. */
export function initAppHeaders(root) {
  return initialize(root, '[data-oj-app-header]', instances, setup);
}
