import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { initOJ, initSidebars, setSidebarCollapsed } from '../src/js/index.js';

const markup = `<aside class="oj-sidebar" data-oj-sidebar>
  <nav class="oj-sidebar-nav" aria-label="Views">
    <a class="oj-nav-link" href="#feed" data-view="feed" aria-current="page">
      <i aria-hidden="true"></i><span data-i18n="feed">Feed</span><span class="oj-badge">5</span>
    </a>
    <a class="oj-nav-link" href="#admin" aria-disabled="true"><span>Admin</span></a>
  </nav>
  <div class="oj-sidebar-footer">
    <button class="oj-nav-link" data-oj-sidebar-toggle type="button" aria-expanded="true">
      <span class="oj-sidebar-collapse-label">Collapse</span>
      <span class="oj-sidebar-expand-label">Expand</span>
    </button>
  </div>
</aside>`;
let sidebar, toggle, feed;
const cleanups = [];

beforeEach(() => {
  document.body.innerHTML = markup;
  sidebar = document.querySelector('aside');
  toggle = sidebar.querySelector('button');
  feed = sidebar.querySelector('a');
});
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
  document.body.replaceChildren();
  vi.restoreAllMocks();
  localStorage.clear();
});

it('owns only the first initialization, reports real changes and restores markup', () => {
  const before = sidebar.outerHTML;
  const changes = [];
  document.body.addEventListener(
    'oj:sidebarchange',
    (event) => changes.push(event.detail),
    { once: true },
  );
  const cleanup = initOJ(sidebar);
  cleanups.push(cleanup);
  initSidebars(document)();
  initOJ()();
  const nav = sidebar.querySelector('nav');
  expect(toggle.getAttribute('aria-controls')).toBe(nav.id);
  toggle.click();
  expect(sidebar.dataset.ojCollapsed).toBe('true');
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  expect(changes).toEqual([{ collapsed: true }]);
  const changed = vi.fn();
  sidebar.addEventListener('oj:sidebarchange', changed);
  expect(setSidebarCollapsed(sidebar, true)).toBe(false);
  expect(setSidebarCollapsed(sidebar, false)).toBe(true);
  expect(changed).toHaveBeenCalledTimes(1);
  expect(sidebar.querySelector('.oj-tooltip')).toBeNull();
  toggle.click();
  expect(localStorage.length).toBe(0);
  cleanup();
  cleanup();
  toggle.click();
  expect(setSidebarCollapsed(sidebar, true)).toBe(false);
  expect(sidebar.outerHTML).toBe(before);
  cleanups.push(initSidebars(sidebar));
  toggle.click();
  expect(sidebar.dataset.ojCollapsed).toBe('true');
});

it('reads translated text literally and leaves routing, descriptions and host state intact', () => {
  sidebar.setAttribute('data-oj-collapsed', '');
  feed.setAttribute('aria-describedby', 'status');
  const route = vi.fn((event) => event.preventDefault());
  feed.addEventListener('click', route);
  const cleanup = initSidebars();
  cleanups.push(cleanup);
  feed.querySelector('[data-i18n]').textContent = '<b>Nachrichten</b>';
  feed.querySelector('.oj-badge').textContent = '9';
  feed.focus();
  const tip = sidebar.querySelector('[role=tooltip]:not([hidden])');
  expect(tip.textContent).toBe('<b>Nachrichten</b> 9');
  expect(tip.children).toHaveLength(0);
  feed.click();
  expect(route).toHaveBeenCalledTimes(1);
  expect(feed.getAttribute('aria-current')).toBe('page');
  expect(feed.getAttribute('href')).toBe('#feed');
  expect(feed.dataset.view).toBe('feed');
  feed.setAttribute('aria-current', 'location');
  feed.querySelector('.oj-badge').hidden = true;
  feed.blur();
  feed.focus();
  expect(tip.textContent).toBe('<b>Nachrichten</b>');
  toggle.focus();
  expect(
    [...sidebar.querySelectorAll('.oj-tooltip')].some(
      (item) => !item.hidden && item.textContent === 'Expand',
    ),
  ).toBe(true);
  cleanup();
  expect(sidebar.contains(feed)).toBe(true);
  expect(feed.getAttribute('aria-current')).toBe('location');
  expect(feed.getAttribute('aria-describedby')).toBe('status');
  expect(feed.querySelector('[data-i18n]').dataset.i18n).toBe('feed');
  expect(sidebar.querySelector('.oj-tooltip')).toBeNull();
});

it('isolates scoped preferences, ignores invalid values and supports null opt-out', () => {
  sidebar.dataset.ojSidebarStorageKey = 'left';
  sidebar.dataset.ojCollapsed = 'true';
  localStorage.setItem('left', 'false');
  localStorage.setItem('right', 'bad');
  const other = sidebar.cloneNode(true);
  document.body.append(other);
  const cleanup = initOJ(sidebar);
  cleanups.push(cleanup, initSidebars(other, { storageKey: 'right' }));
  expect(sidebar.dataset.ojCollapsed).toBe('false');
  expect(other.dataset.ojCollapsed).toBe('true');
  expect(other.querySelector('nav').id).not.toBe(
    sidebar.querySelector('nav').id,
  );
  toggle.click();
  expect(localStorage.getItem('left')).toBe('true');
  setSidebarCollapsed(other, false);
  expect(localStorage.getItem('right')).toBe('false');
  cleanup();
  sidebar.dataset.ojCollapsed = 'false';
  cleanups.push(initSidebars(sidebar, { storageKey: null }));
  expect(sidebar.dataset.ojCollapsed).toBe('false');
  toggle.click();
  toggle.click();
  expect(localStorage.getItem('left')).toBe('true');
});

it('continues to work with unavailable localStorage', () => {
  vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
    throw new Error('denied');
  });
  cleanups.push(initSidebars(sidebar, { storageKey: 'blocked' }));
  toggle.click();
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
});

it('suppresses disabled navigation and toggles while retaining their attributes', () => {
  const admin = sidebar.querySelector('a[aria-disabled]');
  const handler = vi.fn();
  admin.addEventListener('click', handler);
  cleanups.push(initOJ(sidebar));
  admin.querySelector('span').click();
  expect(handler).not.toHaveBeenCalled();
  expect(
    admin.dispatchEvent(
      new MouseEvent('auxclick', { bubbles: true, cancelable: true }),
    ),
  ).toBe(false);
  expect(admin.getAttribute('href')).toBe('#admin');
  toggle.setAttribute('aria-disabled', 'true');
  toggle.click();
  expect(sidebar.dataset.ojCollapsed).toBe('false');
});

it('preserves explicit tooltips and IDs, skips incomplete markup and works without toggles', () => {
  feed.dataset.ojTooltip = 'Custom';
  sidebar.querySelector('nav').id = 'views';
  sidebar.dataset.ojCollapsed = 'true';
  const empty = document.createElement('aside');
  empty.dataset.ojSidebar = '';
  sidebar.after(empty);
  cleanups.push(initOJ());
  expect(setSidebarCollapsed(empty, true)).toBe(false);
  expect(toggle.getAttribute('aria-controls')).toBe('views');
  feed.focus();
  expect(
    document.querySelectorAll('[role=tooltip]:not([hidden])'),
  ).toHaveLength(1);
  expect(
    document.querySelector('[role=tooltip]:not([hidden])').textContent,
  ).toBe('Custom');
  empty.innerHTML = '<nav class="oj-sidebar-nav"></nav>';
  cleanups.push(initSidebars(empty));
  expect(setSidebarCollapsed(empty, true)).toBe(true);
});
