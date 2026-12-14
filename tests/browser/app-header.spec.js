import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const destinations = [
  ['Articles', 'newspaper'],
  ['Watched Folders', 'folder-open'],
  ['Rules', 'filter'],
  ['Digests', 'layer-group'],
  ['Statistics', 'chart-simple'],
  ['Settings', 'gear'],
];

const markup = (
  labels = destinations.map(([label]) => label),
  actions = '',
) => `
  <input class="oj-input" id="before-header" aria-label="Before header" />
  <header class="oj-app-header" data-oj-app-header>
    <a class="oj-app-header-brand" href="#workspace">
      <img class="oj-app-header-logo" src="/stories/assets/no-bullshit-rss.png" width="32" height="32" alt="" />
      <span class="oj-app-header-name">NO BULLSHIT RSS</span>
    </a>
    <nav class="oj-app-header-nav" aria-label="Main navigation">
      <div class="oj-nav" data-oj-app-header-links>
        ${labels
          .map(
            (
              label,
              index,
            ) => `<a class="oj-nav-link" id="header-link-${index}" href="#destination-${index}"${index === 1 ? ' aria-current="page"' : ''}>
              <i class="fa-solid fa-${destinations[index][1]}" aria-hidden="true"></i><span>${label}</span>${index === 1 ? '<span class="oj-badge oj-badge-success">5 active</span>' : ''}
            </a>`,
          )
          .join('')}
      </div>
      <div class="oj-dropdown oj-app-header-more" data-oj-dropdown hidden>
        <button class="oj-button oj-button-ghost" type="button" data-oj-dropdown-trigger>
          More <i class="fa-solid fa-chevron-down" aria-hidden="true"></i>
        </button>
        <div class="oj-menu" data-oj-dropdown-menu aria-label="More navigation" hidden></div>
      </div>
    </nav>
    ${actions ? `<div class="oj-app-header-actions">${actions}</div>` : ''}
  </header>
  <input class="oj-input" id="after-header" aria-label="After header" />`;

async function mount(page, labels, actions) {
  await page.goto('/tests/fixtures.html');
  await page.waitForFunction(() => !!window.oj);
  await page.evaluate(
    (html) => {
      window.cleanupOJ();
      const main = document.querySelector('main');
      main.className = 'oj-stack';
      main.innerHTML = html;
      window.headerLinks = [...main.querySelectorAll('.oj-nav-link')];
      window.headerClicks = 0;
      window.headerLinks.forEach((link) =>
        link.addEventListener('click', (event) => {
          event.preventDefault();
          window.headerClicks += 1;
        }),
      );
      window.headerCleanup = window.oj.initOJ(main);
    },
    markup(labels, actions),
  );
  await page.evaluate(() => document.fonts.ready);
}

const barLinks = (page) => page.locator('[data-oj-app-header-links] > a');
const more = (page) => page.getByRole('button', { name: 'More', exact: true });
const menu = (page) => page.locator('[data-oj-dropdown-menu]');

test('standalone vanilla header supports overflow, theme and About without Storybook', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/examples/vanilla/');
  await page.evaluate(() => document.fonts.ready);
  await page.getByRole('tab', { name: 'History' }).click();
  await more(page).press('ArrowUp');
  const summary = page.getByRole('menuitem', { name: 'Batch summary' });
  await expect(summary).toBeFocused();
  await summary.press('Enter');
  await expect(page).toHaveURL(/#tool-summary$/);
  await expect(page.locator('#tool-summary')).toBeVisible();

  const theme = page.getByRole('button', { name: 'Dark theme' });
  await expect(theme).toHaveAttribute('aria-pressed', 'false');
  await theme.press('Space');
  await expect(page.locator('html')).toHaveAttribute('data-oj-theme', 'dark');
  const about = page.getByRole('button', { name: 'About this example' });
  await about.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Image workspace' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(about).toBeFocused();

  await about.press('Enter');
  await expect(dialog).toBeVisible();
  await page.evaluate(() =>
    window.dispatchEvent(new PageTransitionEvent('pagehide')),
  );
  await expect(page.locator('#app')).toBeEmpty();
});

async function expectOriginalLinks(page) {
  expect(
    await page.evaluate(() => {
      const links = [
        ...document.querySelectorAll('.oj-app-header .oj-nav-link'),
      ];
      return (
        links.length === window.headerLinks.length &&
        window.headerLinks.every(
          (original) =>
            links.includes(original) &&
            document.querySelectorAll(`[id="${original.id}"]`).length === 1,
        )
      );
    }),
  ).toBe(true);
}

test('desktop header is flat, 64px high, with a 32px logo and ordered native navigation', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await mount(page);
  await expect(barLinks(page)).toHaveCount(6);
  await expect(more(page)).toBeHidden();
  const header = page.locator('.oj-app-header');
  expect((await header.boundingBox()).height).toBeCloseTo(64, 2);
  const logo = await page.locator('.oj-app-header-logo').boundingBox();
  expect(logo.width).toBeCloseTo(32, 2);
  expect(logo.height).toBeCloseTo(32, 2);
  await expect(barLinks(page).last()).toHaveText('Settings');
  await expect(page.locator('#header-link-1')).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(page.locator('#header-link-1 .oj-badge')).toHaveText('5 active');
  expect(
    await header.evaluate((node) => {
      const style = getComputedStyle(node);
      return {
        border: Number.parseFloat(style.borderBottomWidth),
        shadow: style.boxShadow,
      };
    }),
  ).toEqual({ border: 1, shadow: 'none' });
  await expectOriginalLinks(page);
  await page.screenshot({
    path: testInfo.outputPath('app-header-desktop.png'),
  });
});

test('narrow headers keep every destination and its status in the More menu', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await mount(page);
  await expect(more(page)).toBeVisible();
  await more(page).click();
  await expect(menu(page)).toBeVisible();
  await expect(menu(page).locator('a').last()).toHaveText('Settings');
  await expect(page.locator('#header-link-1 .oj-badge')).toBeVisible();
  const box = await menu(page).boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  await expectOriginalLinks(page);
  await page.screenshot({ path: testInfo.outputPath('app-header-narrow.png') });
  await page.locator('#header-link-5').click();
  expect(await page.evaluate(() => window.headerClicks)).toBe(1);
  await expect(more(page)).toHaveAttribute('aria-expanded', 'false');
});

test('utility actions, the logo and More stay reachable without overlap at 240px and 320px', async ({
  page,
  browserName,
}) => {
  const actions =
    '<button class="oj-icon-button" type="button" aria-label="Workspace actions"><i class="fa-solid fa-ellipsis" aria-hidden="true"></i></button>';
  for (const width of [240, 320]) {
    await page.setViewportSize({ width, height: 720 });
    await mount(page, undefined, actions);
    const trigger = more(page);
    const action = page.getByRole('button', { name: 'Workspace actions' });
    await action.evaluate((node) => {
      window.utilityActivations = 0;
      node.addEventListener('click', () => {
        window.utilityActivations += 1;
      });
    });
    await expect(trigger).toBeVisible();
    await expect(action).toBeVisible();
    const [logoBox, triggerBox, actionBox] = await Promise.all([
      page.locator('.oj-app-header-logo').boundingBox(),
      trigger.boundingBox(),
      action.boundingBox(),
    ]);
    expect(logoBox.width).toBeCloseTo(32, 2);
    expect(logoBox.height).toBeCloseTo(32, 2);
    for (const box of [logoBox, triggerBox, actionBox]) {
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
    }
    expect(logoBox.x + logoBox.width).toBeLessThanOrEqual(triggerBox.x);
    expect(triggerBox.x + triggerBox.width).toBeLessThanOrEqual(actionBox.x);
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
    ).toBe(true);
    await trigger.press('ArrowDown');
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await page.keyboard.press('Tab');
    if (
      browserName === 'webkit' &&
      !(await action.evaluate((node) => node === document.activeElement))
    ) {
      // macOS Safari can exclude buttons from Tab order. Its native Option+Tab
      // command includes them; Linux WebKit normally needs no alternative.
      await expect(page.locator('#after-header')).toBeFocused();
      await trigger.focus();
      await page.keyboard.press('Alt+Tab');
    }
    await expect(action).toBeFocused();
    await page.keyboard.press('Space');
    expect(await page.evaluate(() => window.utilityActivations)).toBe(1);
    await page.keyboard.press('Enter');
    expect(await page.evaluate(() => window.utilityActivations)).toBe(2);
  }
});

test('More supports menu keys, Escape, Tab and visible keyboard focus', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await mount(page);
  const trigger = more(page);
  await trigger.focus();
  await trigger.press('ArrowDown');
  const items = menu(page).getByRole('menuitem');
  await expect(items.first()).toBeFocused();
  await page.keyboard.press('End');
  await expect(items.last()).toBeFocused();
  await page.keyboard.press('Home');
  await expect(items.first()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(items.nth(1)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(menu(page)).toBeHidden();
  expect(
    await trigger.evaluate((node) => getComputedStyle(node).outlineStyle),
  ).not.toBe('none');
  await trigger.press('ArrowUp');
  await expect(items.last()).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#after-header')).toBeFocused();
  await expect(menu(page)).toBeHidden();
  await trigger.focus();
  await trigger.press('Enter');
  await page.keyboard.press('Shift+Tab');
  await expect(menu(page)).toBeHidden();
  expect(
    await page.evaluate(() =>
      Boolean(
        document.activeElement &&
        !document.activeElement.closest('[data-oj-dropdown-menu]') &&
        !document.activeElement.matches('[data-oj-dropdown-trigger]'),
      ),
    ),
  ).toBe(true);
});

test('resizing preserves link identity, order, current state and useful focus', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await mount(page);
  const settings = page.locator('#header-link-5');
  await settings.focus();
  await page.setViewportSize({ width: 320, height: 720 });
  await expect(more(page)).toBeFocused();
  await more(page).press('ArrowUp');
  await expect(settings).toBeFocused();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(barLinks(page)).toHaveCount(6);
  await expect(settings).toBeFocused();
  await expect(menu(page)).toBeHidden();
  await expect(more(page)).toBeHidden();
  expect(
    await barLinks(page).evaluateAll((links) => links.map((link) => link.id)),
  ).toEqual(destinations.map((_, index) => `header-link-${index}`));
  await expectOriginalLinks(page);
  await expect(page.locator('#header-link-1')).toHaveAttribute(
    'aria-current',
    'page',
  );
});

test('long labels and translated app names fit narrow windows in either text direction', async ({
  page,
}) => {
  const labels = destinations.map(([label], index) =>
    index === 1
      ? `${label} with a deliberately long translated description`
      : label,
  );
  await page.setViewportSize({ width: 320, height: 720 });
  await mount(page, labels);
  await page.locator('.oj-app-header-name').evaluate((node) => {
    node.textContent =
      'A very long application name for a narrow desktop window';
  });
  for (const direction of ['ltr', 'rtl']) {
    await page.locator('.oj-app-header').evaluate((node, value) => {
      node.dir = value;
    }, direction);
    await more(page).click();
    await expect(menu(page)).toBeVisible();
    await expect(page.locator('#header-link-1')).toBeVisible();
    const box = await menu(page).boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(320);
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
    ).toBe(true);
    await page.keyboard.press('Escape');
  }
  await expectOriginalLinks(page);
});

test('the open header menu passes WCAG checks and cleanup restores the authored navigation', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await mount(page);
  await more(page).click();
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(result.violations).toEqual([]);
  await page.evaluate(() => {
    const duplicate = window.oj.initAppHeaders(document.querySelector('main'));
    duplicate();
  });
  await expect(menu(page)).toBeVisible();
  await page.evaluate(() => window.headerCleanup());
  await expect(barLinks(page)).toHaveCount(6);
  await expect(more(page)).toBeHidden();
  for (const link of await barLinks(page).all()) {
    await expect(link).not.toHaveAttribute('role');
    await expect(link).not.toHaveAttribute('tabindex');
  }
  await expectOriginalLinks(page);
});

test('without JavaScript every native destination remains visible and the header can wrap', async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    baseURL,
    viewport: { width: 320, height: 720 },
  });
  try {
    const page = await context.newPage();
    await page.goto('/tests/fixtures.html');
    await page.setContent(`<!doctype html><html lang="en" data-oj-theme="dark"><head>
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>Header without JavaScript</title><link rel="stylesheet" href="/dist/styles.css" />
      </head><body class="oj-app"><main>${markup()}</main></body></html>`);
    await expect(barLinks(page)).toHaveCount(6);
    for (const link of await barLinks(page).all()) {
      await expect(link).toBeVisible();
      const box = await link.boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(320);
    }
    await expect(more(page)).toBeHidden();
  } finally {
    await context.close();
  }
});
