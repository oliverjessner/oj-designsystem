import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function mount(page, options = {}) {
  await page.goto('/tests/fixtures.html');
  await page.waitForFunction(() => !!window.oj);
  await page.evaluate((config) => {
    window.cleanupOJ();
    const main = document.querySelector('main');
    main.removeAttribute('class');
    window.settings = window.oj.createAppSettings({
      appName: 'BulkPixel',
      logo: '/stories/assets/about/bulkpixel.png',
      ...config,
    });
    main.replaceChildren(window.settings.node);
  }, options);
  await page.evaluate(() => document.fonts.ready);
}

test('native arrow keys change appearance, language and the localized About dialog without losing focus', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await mount(page);
  const scope = page.locator('html');
  const appearance = page.getByRole('radiogroup', { name: 'Appearance' });
  const system = appearance.getByRole('radio', { name: 'System' });
  await expect(system).toBeChecked();
  await system.focus();
  await page.keyboard.press('ArrowRight');
  await expect(appearance.getByRole('radio', { name: 'Light' })).toBeChecked();
  await expect(page.locator('[data-oj-preview="light"]')).toHaveCSS(
    'outline-style',
    'solid',
  );
  await page.keyboard.press('ArrowRight');
  await expect(scope).toHaveAttribute('data-oj-theme', 'dark');
  const language = page.getByRole('radiogroup', { name: 'Language' });
  await language.getByRole('radio', { name: 'English' }).focus();
  await page.keyboard.press('ArrowRight');
  const german = page.getByRole('radio', { name: 'Deutsch' });
  await expect(german).toBeChecked();
  await expect(german).toBeFocused();
  await expect(page.getByText('Deutsch', { exact: true })).toHaveCSS(
    'outline-style',
    'solid',
  );
  await expect(
    page.getByRole('heading', { name: 'Einstellungen' }),
  ).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Dunkel' })).toBeChecked();
  const about = page.getByRole('button', { name: 'Über BulkPixel' });
  await about.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'BulkPixel' });
  await expect(dialog.getByRole('button', { name: 'Schließen' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(about).toBeFocused();
  await page.getByText('English', { exact: true }).click();
  await page.getByRole('button', { name: 'About BulkPixel' }).click();
  await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused();
  await page.evaluate(() => window.settings.dispose());
  await expect(dialog).toHaveCount(0);
});

test('persists user choices across reloads and resumes following system changes', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await mount(page);
  await page.locator('[data-oj-preview="dark"]').click();
  await page.getByText('Deutsch', { exact: true }).click();
  await mount(page);
  await expect(page.getByRole('radio', { name: 'Dunkel' })).toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-oj-theme', 'dark');
  await page.locator('[data-oj-preview="system"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-oj-theme', 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-oj-theme', 'dark');
  await expect(page.getByRole('radio', { name: 'System' })).toBeChecked();
});

for (const theme of ['light', 'dark']) {
  test(`fits compact and desktop windows in ${theme} with accessible group labels`, async ({
    page,
  }, testInfo) => {
    for (const width of [1000, 320, 240]) {
      await page.setViewportSize({ width, height: 960 });
      await mount(page, {
        appName:
          width === 240 ? 'VeryLongApplicationNameWithoutSpaces' : 'BulkPixel',
        version: '3.3.0',
        defaultLanguage: 'de',
        theme: { defaultTheme: theme },
      });
      const settings = page.locator('.oj-app-settings');
      await expect(
        settings.getByRole('radiogroup', { name: 'Darstellung' }),
      ).toBeVisible();
      await expect(
        settings.getByRole('radiogroup', { name: 'Sprache' }),
      ).toBeVisible();
      await expect(settings.locator('img')).toHaveJSProperty('complete', true);
      expect(
        await settings.locator('img').evaluate((image) => image.naturalWidth),
      ).toBeGreaterThan(0);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      const issues = await new AxeBuilder({ page })
        .include('.oj-app-settings')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(issues.violations).toEqual([]);
      if (testInfo.project.name === 'chromium')
        await page.screenshot({
          path: testInfo.outputPath(`settings-${theme}-${width}.png`),
        });
    }
  });
}
