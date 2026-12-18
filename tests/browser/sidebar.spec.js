import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// macOS WebKit uses Option+Tab to include links and buttons in tab order.
function nextControl(page, browserName) {
  return page.keyboard.press(
    browserName === 'webkit' && process.platform === 'darwin'
      ? 'Alt+Tab'
      : 'Tab',
  );
}

async function openStory(page, id) {
  await page.goto(
    `/storybook-static/iframe.html?id=components-sidebar--${id}&viewMode=story&globals=a11y.manual:!true`,
  );
  await expect(page.locator('[data-oj-sidebar-toggle]')).toHaveAttribute(
    'aria-expanded',
    /true|false/,
  );
  await page.evaluate(() => document.fonts.ready);
}
const midpoint = (box) => box.y + box.height / 2;

async function expectNoHorizontalScroll(sidebar) {
  for (const element of [sidebar, sidebar.locator('.oj-sidebar-brand')]) {
    expect(
      await element.evaluate((node) => node.scrollWidth - node.clientWidth),
    ).toBe(0);
  }
}

test('keyboard collapse keeps names, focus, tooltips and host navigation intact', async ({
  page,
  browserName,
}) => {
  await openStory(page, 'rss-expanded-light');
  const sidebar = page.locator('.oj-sidebar');
  const toggle = page.getByRole('button', { name: 'Collapse sidebar' });
  const watch = page.getByRole('link', { name: 'Watchdog 2' });
  const nav = page.getByRole('navigation');
  await expect(sidebar).toHaveCSS('width', '220px');
  expect(
    Math.abs(
      midpoint(await sidebar.boundingBox()) - midpoint(await nav.boundingBox()),
    ),
  ).toBeLessThan(1);
  const links = await nav.locator('a').all();
  const before = await Promise.all(links.map((link) => link.boundingBox()));
  await toggle.press('Space');
  const expand = page.getByRole('button', { name: 'Expand sidebar' });
  await expect(expand).toBeFocused();
  await expect(expand).toHaveAttribute('aria-expanded', 'false');
  await expect(sidebar).toHaveCSS('width', '56px');
  await expectNoHorizontalScroll(sidebar);
  const box = await sidebar.boundingBox();
  for (const [index, link] of links.entries()) {
    const glyph = await link.locator('i').boundingBox();
    expect(
      Math.abs(glyph.x + glyph.width / 2 - (box.x + box.width / 2)),
    ).toBeLessThan(1);
    expect((await link.boundingBox()).y).toBe(before[index].y);
  }
  await expect(watch.locator('.oj-badge')).toHaveCSS('opacity', '0');
  await watch.hover();
  const tooltip = page.getByRole('tooltip', { name: 'Watchdog 2' });
  await expect(tooltip).toBeVisible();
  expect((await tooltip.boundingBox()).x).toBeGreaterThanOrEqual(
    (await watch.boundingBox()).x + (await watch.boundingBox()).width,
  );
  await page.keyboard.press('Escape');
  await expect(tooltip).toBeHidden();
  await page.mouse.move(400, 200);
  await page.getByRole('link', { name: 'Most read' }).focus();
  await nextControl(page, browserName);
  await expect(watch).toBeFocused();
  await expect(watch).toHaveCSS('outline-style', 'solid');
  await expect(tooltip).toBeVisible();
  await watch.press('Enter');
  await expect(watch).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('heading', { name: 'Watchdog' })).toBeVisible();
  await expect(watch).toHaveAttribute('href', '#watchdog');
  await expand.press('Enter');
  await expect(toggle).toBeFocused();
  await expect(sidebar).toHaveCSS('width', '220px');
  await expect(sidebar.locator('[role="tooltip"]')).toHaveCount(0);
});

test('short windows keep the last destination reachable and actions pinned', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 540, height: 245 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openStory(page, 'pitchary-collapsed-dark');
  const sidebar = page.locator('.oj-sidebar');
  const nav = page.getByRole('navigation');
  const brand = page.locator('.oj-sidebar-brand');
  const footer = page.locator('.oj-sidebar-footer');
  const last = nav.getByRole('link').last();
  const top = await brand.boundingBox();
  const bottom = await footer.boundingBox();
  expect(
    await nav.evaluate((node) => node.scrollHeight > node.clientHeight),
  ).toBe(true);
  await nav.getByRole('link').first().focus();
  for (let i = 1; i < (await nav.getByRole('link').count()); i++)
    await nextControl(page, browserName);
  await expect(last).toBeFocused();
  await expect(last).toBeInViewport({ ratio: 0.95 });
  expect(await nav.evaluate((node) => node.scrollTop)).toBeGreaterThan(0);
  expect(await brand.boundingBox()).toEqual(top);
  expect(await footer.boundingBox()).toEqual(bottom);
  await expect(sidebar).toHaveCSS('transition-duration', '0s');
  await sidebar.evaluate((node) => {
    node.style.setProperty('--oj-sidebar-width', '252px');
    node.style.setProperty('--oj-sidebar-collapsed-width', '68px');
  });
  await expect(sidebar).toHaveCSS('width', '68px');
  await expectNoHorizontalScroll(sidebar);
  const glyph = await last.locator('i').boundingBox();
  expect(Math.abs(glyph.x + glyph.width / 2 - 34)).toBeLessThan(1);
  await page.getByRole('button', { name: 'Ausklappen' }).press('Enter');
  await expect(sidebar).toHaveCSS('width', '252px');
  await expect(last).toBeInViewport({ ratio: 0.95 });
  await expectNoHorizontalScroll(sidebar);
});

test('packaged ESM restores preferences, handles disabled links and cleans up in both themes', async ({
  page,
  browserName,
}) => {
  await page.goto('/tests/fixtures.html');
  await page.waitForFunction(() => !!window.oj);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => {
    window.cleanupOJ();
    document.querySelector('main').innerHTML =
      `<aside class="oj-sidebar" data-oj-sidebar data-oj-sidebar-storage-key="app.nav">
      <nav class="oj-sidebar-nav" aria-label="App">
        <a class="oj-nav-link" href="#home" aria-current="page"><i class="fa-solid fa-house" aria-hidden="true"></i><span>Home</span></a>
        <a class="oj-nav-link" href="#blocked" aria-disabled="true"><i class="fa-solid fa-lock" aria-hidden="true"></i><span>Reports</span></a>
      </nav>
      <div class="oj-sidebar-footer">
        <button type="button" class="oj-nav-link" disabled><i class="fa-solid fa-gear" aria-hidden="true"></i><span>Settings</span></button>
        <button type="button" class="oj-nav-link" data-oj-sidebar-toggle><i class="fa-solid fa-angles-left" aria-hidden="true"></i><span>Sidebar</span></button>
      </div>
    </aside>`;
    localStorage.setItem('app.nav', 'true');
    window.cleanupOJ = window.oj.initOJ();
  });
  const sidebar = page.locator('.oj-sidebar');
  const blocked = page.getByRole('link', { name: 'Reports' });
  await expect(sidebar).toHaveCSS('width', '56px');
  await blocked.press('Enter');
  await expect(page).not.toHaveURL(/#blocked$/);
  await nextControl(page, browserName);
  await expect(page.getByRole('button', { name: 'Sidebar' })).toBeFocused();
  for (const theme of ['light', 'dark']) {
    await sidebar.evaluate((node, theme) => {
      node.dataset.ojTheme = theme;
    }, theme);
    for (const collapsed of [false, true]) {
      await sidebar.evaluate(
        (node, value) => window.oj.setSidebarCollapsed(node, value),
        collapsed,
      );
      await expect(sidebar).toHaveCSS('width', collapsed ? '56px' : '220px');
      expect(await page.evaluate(() => localStorage.getItem('app.nav'))).toBe(
        String(collapsed),
      );
      const audit = await new AxeBuilder({ page })
        .include('.oj-sidebar')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(audit.violations).toEqual([]);
    }
  }
  await page.evaluate(() => window.cleanupOJ());
  await expect(sidebar).not.toHaveAttribute('data-oj-collapsed');
  await expect(sidebar.locator('[role=tooltip]')).toHaveCount(0);
});
