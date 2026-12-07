import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { PRODUCT_ACCENTS, resolveAccent } from '../../.storybook/accents.js';

const products = PRODUCT_ACCENTS.filter(({ value }) => value !== 'pinefetch');
const complete = {
  appName: 'Local workspace',
  logo: '/stories/assets/about/bulkpixel.png',
  version: '1.2.3',
  description: 'Application details supplied by the host.',
  author: 'Oliver Jessner',
  license: 'MIT',
  website: 'https://example.com/application',
  sourceCode: 'https://example.com/application/source',
};
const modal = (page) => page.locator('.oj-about-modal');
const close = (page) =>
  modal(page).getByRole('button', { name: 'Close', exact: true });

test.beforeEach(async ({ page }) => {
  await page.goto('/tests/fixtures.html');
  await page.waitForFunction(() => !!window.oj);
});

async function mount(
  page,
  config = complete,
  theme = 'dark',
  behavior = 'success',
) {
  await page.evaluate(
    ({ config, theme, behavior }) => {
      window.about?.dispose();
      window.cleanupOJ();
      const main = document.querySelector('main');
      main.replaceChildren();
      // Verify that the modal inherits a nested scope even in the native top layer.
      document.documentElement.dataset.ojTheme =
        theme === 'dark' ? 'light' : 'dark';
      main.dataset.ojTheme = theme;
      const trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'oj-button';
      trigger.textContent = 'About';
      trigger.id = 'about-trigger';
      window.aboutCalls = [];
      window.aboutErrors = [];
      window.aboutEvents = [];
      window.aboutNativeOpens = 0;
      window.open = () => {
        window.aboutNativeOpens += 1;
      };
      window.about = window.oj.createAboutModal({
        ...config,
        onOpenExternal(url) {
          window.aboutCalls.push(url);
          if (behavior === 'throw') throw new Error('Host failed');
          if (behavior === 'reject')
            return Promise.reject(new Error('Host failed'));
        },
      });
      window.about.node.addEventListener('oj:openerror', (event) =>
        window.aboutErrors.push(event.detail.url),
      );
      for (const name of ['oj:open', 'oj:close'])
        window.about.node.addEventListener(name, () =>
          window.aboutEvents.push(name),
        );
      trigger.addEventListener('click', () => window.about.open(trigger));
      main.append(trigger, window.about.node);
    },
    { config, theme, behavior },
  );
  await page.locator('#about-trigger').focus();
  await page.locator('#about-trigger').press('Enter');
  await expect(modal(page)).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

async function keyboardFocus(page, target, key, browserName) {
  const previous = await page.evaluateHandle(() => document.activeElement);
  await page.keyboard.press(key);
  if (
    browserName === 'webkit' &&
    !(await target.evaluate((node) => node === document.activeElement))
  ) {
    // macOS Safari's native Option+Tab includes buttons when plain Tab does not.
    await previous.evaluate((node) => node.focus());
    await page.keyboard.press(key === 'Tab' ? 'Alt+Tab' : 'Alt+Shift+Tab');
  }
  await previous.dispose();
  await expect(target).toBeFocused();
}

for (const theme of ['light', 'dark']) {
  test(`fixed product composition, focus styling and WCAG in ${theme} at desktop and narrow widths`, async ({
    page,
  }, testInfo) => {
    for (const width of [900, 320, 240]) {
      await page.setViewportSize({ width, height: 800 });
      let reference;
      for (const product of products) {
        const accent = resolveAccent(product.value, theme);
        await mount(
          page,
          {
            ...complete,
            appName: product.title,
            logo: `/stories/assets/about/${product.value}.png`,
            accent,
          },
          theme,
        );
        await expect(modal(page)).toHaveAccessibleName(product.title);
        await expect(close(page)).toBeFocused();
        await expect(modal(page).getByRole('button')).toHaveText([
          'Website',
          'Source code',
          'Close',
        ]);
        const metrics = await modal(page).evaluate((node) => {
          const css = (element) => getComputedStyle(element);
          const content = node.querySelector('.oj-about-panel');
          const actions = node.querySelector('.oj-about-panel-actions');
          const buttons = [...node.querySelectorAll('button')];
          return {
            accent: css(node)
              .getPropertyValue('--oj-accent')
              .trim()
              .toUpperCase(),
            scheme: css(node).colorScheme,
            geometry: {
              frame: css(node).borderTopWidth,
              padding: css(node).padding,
              contentBorder: css(content).borderTopWidth,
              contentPadding: css(content).padding,
              contentShadow: css(content).boxShadow,
              gap: css(content).gap,
              actionGap: css(actions).gap,
              buttons: buttons.map((button) => ({
                width: button.getBoundingClientRect().width,
                height: button.getBoundingClientRect().height,
                padding: css(button).padding,
                font: css(button).font,
                radius: css(button).borderRadius,
              })),
              focus: {
                style: css(buttons[2]).outlineStyle,
                width: css(buttons[2]).outlineWidth,
                offset: css(buttons[2]).outlineOffset,
              },
            },
          };
        });
        expect(metrics.accent).toBe(accent);
        expect(metrics.scheme).toBe(theme);
        expect(metrics.geometry.frame).toBe('1px');
        expect(metrics.geometry.contentBorder).toBe('0px');
        expect(metrics.geometry.contentPadding).toBe('0px');
        expect(metrics.geometry.contentShadow).toBe('none');
        expect(metrics.geometry.focus).toEqual({
          style: 'solid',
          width: '2px',
          offset: '3px',
        });
        expect(
          new Set(metrics.geometry.buttons.map(({ height }) => height)).size,
        ).toBe(1);
        const widths = metrics.geometry.buttons.map(({ width }) => width);
        expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(1);
        if (reference) expect(metrics.geometry).toEqual(reference);
        reference = metrics.geometry;
        for (const button of await modal(page).getByRole('button').all()) {
          await button.focus();
          expect(
            await button.evaluate(
              (node) => getComputedStyle(node).outlineStyle,
            ),
          ).toBe('solid');
        }
        const bounds = await modal(page).boundingBox();
        expect(bounds.x).toBeGreaterThanOrEqual(0);
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(width);
        expect(
          await modal(page).evaluate(
            (node) => node.scrollWidth <= node.clientWidth + 1,
          ),
        ).toBe(true);
        const scan = await new AxeBuilder({ page })
          .include('.oj-about-modal')
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
          .analyze();
        expect(scan.violations).toEqual([]);
        await modal(page).screenshot({
          path: testInfo.outputPath(`${product.value}-${theme}-${width}.png`),
          animations: 'disabled',
        });
        await page.keyboard.press('Escape');
        await expect(modal(page)).toBeHidden();
        await expect(page.locator('#about-trigger')).toBeFocused();
      }
    }
  });

  test(`native keyboard actions, inert background, Escape, Close and reopening in ${theme}`, async ({
    page,
    browserName,
  }) => {
    await mount(page, complete, theme);
    const initialURL = page.url();
    const website = modal(page).getByRole('button', {
      name: 'Website',
      exact: true,
    });
    const source = modal(page).getByRole('button', {
      name: 'Source code',
      exact: true,
    });
    await expect(close(page)).toBeFocused();
    await page.locator('#about-trigger').evaluate((node) => node.focus());
    await expect(close(page)).toBeFocused();
    await keyboardFocus(page, source, 'Shift+Tab', browserName);
    await keyboardFocus(page, website, 'Shift+Tab', browserName);
    await website.press('Enter');
    await keyboardFocus(page, source, 'Tab', browserName);
    await source.press('Space');
    await keyboardFocus(page, close(page), 'Tab', browserName);
    // Traversing the modal boundary never focuses an inert background control.
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
    expect(
      await page
        .locator('#about-trigger')
        .evaluate((node) => node === document.activeElement),
    ).toBe(false);
    await page.keyboard.press('Escape');
    await expect(modal(page)).toBeHidden();
    await expect(page.locator('#about-trigger')).toBeFocused();
    // Native close events are queued; observe completion before reopening.
    await expect
      .poll(() => page.evaluate(() => window.aboutEvents))
      .toEqual(['oj:open', 'oj:close']);
    await page.locator('#about-trigger').press('Enter');
    await expect(close(page)).toBeFocused();
    await close(page).press('Space');
    await expect(modal(page)).toBeHidden();
    await expect(page.locator('#about-trigger')).toBeFocused();
    expect(await page.evaluate(() => window.aboutCalls)).toEqual([
      complete.website,
      complete.sourceCode,
    ]);
    expect(await page.evaluate(() => window.aboutNativeOpens)).toBe(0);
    await expect
      .poll(() => page.evaluate(() => window.aboutEvents))
      .toEqual(['oj:open', 'oj:close', 'oj:open', 'oj:close']);
    expect(page.url()).toBe(initialURL);
  });

  test(`long content scrolls with reachable actions in a short narrow ${theme} window at 200% text size`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 320 });
    await page.locator('html').evaluate((node) => {
      node.style.fontSize = '200%';
    });
    const long = 'LongUnbrokenMetadata'.repeat(6);
    await mount(
      page,
      {
        ...complete,
        appName: long,
        version: long,
        author: long,
        license: long,
        description: `${long} ${long}`,
      },
      theme,
    );
    const bounds = await modal(page).boundingBox();
    expect(bounds.y).toBeGreaterThanOrEqual(0);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(320);
    expect(
      await modal(page).evaluate(
        (node) => node.scrollHeight > node.clientHeight,
      ),
    ).toBe(true);
    for (const item of await modal(page).locator('h2, p, dt, dd, button').all())
      expect(
        await item.evaluate((node) => node.scrollWidth <= node.clientWidth + 1),
      ).toBe(true);
    await modal(page)
      .getByRole('button', { name: 'Website', exact: true })
      .click();
    await close(page).click();
    await expect(modal(page)).toBeHidden();
    await expect(page.locator('#about-trigger')).toBeFocused();
    expect(await page.evaluate(() => window.aboutCalls)).toEqual([
      complete.website,
    ]);
  });
}

test('theme changes while open, host failures and disposal keep their ownership', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  for (const behavior of ['throw', 'reject']) {
    await mount(page, { ...complete, accent: '#4D8DFF' }, 'light', behavior);
    await page.locator('main').evaluate((node) => {
      node.dataset.ojTheme = 'dark';
    });
    expect(
      await modal(page).evaluate((node) => getComputedStyle(node).colorScheme),
    ).toBe('dark');
    await modal(page)
      .getByRole('button', { name: 'Website', exact: true })
      .click();
    await expect
      .poll(() => page.evaluate(() => window.aboutErrors))
      .toEqual([complete.website]);
    await page.evaluate(() => {
      window.about.dispose();
      window.about.dispose();
    });
    await expect(modal(page)).toBeHidden();
    await expect(page.locator('#about-trigger')).toBeFocused();
    await page.evaluate(() =>
      window.about.node.querySelector('button').click(),
    );
    expect(await page.evaluate(() => window.aboutCalls)).toEqual([
      complete.website,
    ]);
  }
  expect(errors).toEqual([]);
});
