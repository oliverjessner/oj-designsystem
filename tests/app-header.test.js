import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { initAppHeaders, initDropdowns, initOJ } from '../src/js/index.js';

let frames;
let nextFrame;
const cleanups = [];
const own = (cleanup) => {
  cleanups.push(cleanup);
  return cleanup;
};
const key = (node, name) =>
  node.dispatchEvent(
    new KeyboardEvent('keydown', {
      key: name,
      bubbles: true,
      cancelable: true,
    }),
  );
const flush = () => {
  for (const [id, callback] of [...frames]) {
    frames.delete(id);
    callback();
  }
};

beforeEach(() => {
  frames = new Map();
  nextFrame = 0;
  vi.stubGlobal('requestAnimationFrame', (callback) => {
    frames.set(++nextFrame, callback);
    return nextFrame;
  });
  vi.stubGlobal('cancelAnimationFrame', (id) => frames.delete(id));
});
afterEach(() => {
  while (cleanups.length) cleanups.pop()();
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function mount() {
  const header = document.createElement('header');
  header.className = 'oj-app-header';
  header.setAttribute('data-oj-app-header', '');
  header.innerHTML = `
    <a class="oj-app-header-brand" href="#home"><span class="oj-app-header-name">App</span></a>
    <nav class="oj-app-header-nav" aria-label="Main" style="column-gap:4px">
      <div class="oj-nav" data-oj-app-header-links style="column-gap:4px">
        <a class="oj-nav-link" href="#home" aria-current="page" tabindex="0">Home</a>
        <a class="oj-nav-link" href="#folders">Folders <span class="oj-badge">5 active</span></a>
        <a class="oj-nav-link" href="#settings">Settings</a>
      </div>
      <div class="oj-dropdown oj-app-header-more" data-oj-dropdown hidden>
        <button type="button" class="oj-button" data-oj-dropdown-trigger>More</button>
        <div class="oj-menu" data-oj-dropdown-menu role="menu" aria-label="More navigation" hidden></div>
      </div>
    </nav>
    <div class="oj-app-header-actions"><button class="oj-icon-button" aria-label="Theme">Theme</button></div>`;
  document.body.append(header);
  const links = header.querySelector('[data-oj-app-header-links]');
  const navigation = header.querySelector('nav');
  const more = header.querySelector('.oj-app-header-more');
  const trigger = more.querySelector('button');
  const menu = more.querySelector('[data-oj-dropdown-menu]');
  const items = [...links.children];
  let width = 400;
  let itemWidth = 100;
  const rect = (value) => ({
    x: 0,
    y: 0,
    left: 0,
    right: value,
    top: 0,
    bottom: 36,
    width: value,
    height: 36,
  });
  vi.spyOn(navigation, 'getBoundingClientRect').mockImplementation(() =>
    rect(width),
  );
  vi.spyOn(more, 'getBoundingClientRect').mockImplementation(() => rect(80));
  for (const item of items)
    vi.spyOn(item, 'getBoundingClientRect').mockImplementation(() =>
      rect(itemWidth),
    );
  return {
    header,
    links,
    more,
    trigger,
    menu,
    items,
    resize(value) {
      width = value;
      window.dispatchEvent(new Event('resize'));
      flush();
    },
    setItemWidth(value) {
      itemWidth = value;
    },
  };
}

it('uses original anchors and ordered trailing overflow without duplicating navigation or status', () => {
  const { header, links, more, menu, items, resize } = mount();
  own(initAppHeaders(header));
  expect(more.hidden).toBe(true);
  expect([...links.children]).toEqual(items);
  resize(240);
  expect([...links.children]).toEqual(items.slice(0, 1));
  expect([...menu.children]).toEqual(items.slice(1));
  expect(header.querySelectorAll('a.oj-nav-link')).toHaveLength(3);
  expect(header.querySelectorAll('.oj-badge')).toHaveLength(1);
  expect(items[0].getAttribute('aria-current')).toBe('page');
  expect(items[0].getAttribute('tabindex')).toBe('0');
  expect(items[1].getAttribute('role')).toBe('menuitem');
  expect(items[1].tabIndex).toBe(-1);
  resize(400);
  expect([...links.children]).toEqual(items);
  expect(menu.children).toHaveLength(0);
  expect(items[1].hasAttribute('role')).toBe(false);
  expect(items[1].hasAttribute('tabindex')).toBe(false);
});

it('reuses dropdown keyboard and select events while preserving anchor event listeners', () => {
  const { header, trigger, menu, items, resize } = mount();
  const clicked = vi.fn();
  const selected = vi.fn();
  items[2].addEventListener('click', clicked);
  header.addEventListener('oj:select', selected);
  own(initOJ(header));
  resize(240);
  key(trigger, 'ArrowDown');
  expect(menu.hidden).toBe(false);
  expect(document.activeElement).toBe(items[1]);
  key(items[1], 'End');
  expect(document.activeElement).toBe(items[2]);
  key(items[2], 'Enter');
  expect(clicked).toHaveBeenCalledTimes(1);
  expect(selected).toHaveBeenCalledTimes(1);
  expect(selected.mock.calls[0][0].detail.item).toBe(items[2]);
  expect(document.activeElement).toBe(trigger);
  expect(menu.hidden).toBe(true);
});

it('keeps focus useful when a link enters or leaves overflow during a resize', () => {
  const { header, trigger, menu, items, resize } = mount();
  own(initAppHeaders(header));
  items[2].focus();
  resize(240);
  expect(document.activeElement).toBe(trigger);
  key(trigger, 'ArrowUp');
  expect(document.activeElement).toBe(items[2]);
  resize(220);
  expect(menu.hidden).toBe(false);
  expect(document.activeElement).toBe(items[2]);
  resize(400);
  expect(menu.hidden).toBe(true);
  expect(document.activeElement).toBe(items[2]);
});

it('restores authored markup and attributes on cleanup, stays idempotent and can initialize again', () => {
  const fixture = mount();
  const { header, trigger, items, resize } = fixture;
  const original = header.outerHTML;
  const first = own(initAppHeaders(header));
  const second = initAppHeaders(header);
  second();
  resize(240);
  key(trigger, 'ArrowUp');
  expect(document.activeElement).toBe(items[2]);
  first();
  first();
  expect(header.outerHTML).toBe(original);
  expect(document.activeElement).toBe(items[2]);
  own(initAppHeaders(header));
  resize(240);
  key(trigger, 'ArrowDown');
  expect(document.activeElement).toBe(items[1]);
});

it('does not dispose an independently initialized dropdown or an outside header', () => {
  const first = mount();
  const second = mount();
  const disposeDropdown = own(initDropdowns(first.more));
  const disposeHeader = own(initAppHeaders(first.header));
  first.resize(240);
  expect(first.header.hasAttribute('data-oj-app-header-ready')).toBe(true);
  expect(second.header.hasAttribute('data-oj-app-header-ready')).toBe(false);
  disposeHeader();
  first.more.hidden = false;
  key(first.trigger, 'ArrowDown');
  expect(first.trigger.getAttribute('aria-expanded')).toBe('true');
  disposeDropdown();
  expect(first.trigger.hasAttribute('aria-expanded')).toBe(false);
});

it('remeasures changed labels and badges and retains dynamically added links on cleanup', async () => {
  const { header, links, more, items, setItemWidth } = mount();
  const cleanup = own(initAppHeaders(header));
  setItemWidth(160);
  items[1].querySelector('.oj-badge').textContent = 'An updated longer status';
  await Promise.resolve();
  flush();
  expect(more.hidden).toBe(false);
  const added = document.createElement('a');
  added.className = 'oj-nav-link';
  added.href = '#new';
  added.textContent = 'New navigation';
  links.append(added);
  await Promise.resolve();
  flush();
  cleanup();
  expect([...links.children]).toEqual([...items, added]);
  expect(added.hasAttribute('role')).toBe(false);
});

it('preserves links removed or moved by the consumer before a queued reflow', () => {
  const { header, links, items, resize } = mount();
  const cleanup = own(initAppHeaders(header));
  resize(240);
  items[1].remove();
  const outside = document.createElement('nav');
  document.body.append(outside);
  outside.append(items[2]);
  cleanup();
  expect([...links.children]).toEqual(items.slice(0, 1));
  expect(items[1].isConnected).toBe(false);
  expect(items[2].parentElement).toBe(outside);
  expect(items[2].hasAttribute('role')).toBe(false);
});

it('ignores incomplete markup and returns a harmless cleanup without a browser root', () => {
  const header = document.createElement('header');
  header.setAttribute('data-oj-app-header', '');
  document.body.append(header);
  expect(() => initAppHeaders(header)()).not.toThrow();
  expect(header.hasAttribute('data-oj-app-header-ready')).toBe(false);
  expect(() => initAppHeaders(null)()).not.toThrow();
});
