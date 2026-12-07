import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('semantic text, fields, focus and indicators retain AA contrast in both themes', async ({
  page,
}) => {
  await page.goto('/tests/fixtures.html');
  await page.waitForFunction(() => !!window.oj);
  const failures = await page.evaluate(() => {
    const root = document.documentElement;
    const probe = document.createElement('span');
    probe.setAttribute('aria-hidden', 'true');
    document.body.append(probe);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    const luminance = (token) => {
      if (!getComputedStyle(root).getPropertyValue(token).trim())
        throw new Error('Undefined public color token: ' + token);
      probe.style.color = 'var(' + token + ')';
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = getComputedStyle(probe).color;
      context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data]
        .slice(0, 3)
        .map((part) => {
          const value = part / 255;
          return value <= 0.04045
            ? value / 12.92
            : ((value + 0.055) / 1.055) ** 2.4;
        })
        .reduce(
          (sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index],
          0,
        );
    };
    const failures = [];
    const check = (theme, accent, foreground, background, minimum) => {
      const a = luminance(foreground);
      const b = luminance(background);
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      if (ratio < minimum)
        failures.push({
          theme,
          accent,
          foreground,
          background,
          ratio,
          minimum,
        });
    };
    const accents = [
      '#22c55e',
      '#7d34c5',
      '#3b82f6',
      '#f97316',
      '#ef4444',
      '#4d8dff',
      '#fedd3e',
      '#5af4d4',
      '#007d68',
    ];
    for (const theme of ['dark', 'light']) {
      root.dataset.ojTheme = theme;
      for (const accent of accents) {
        root.style.setProperty('--oj-accent', accent);
        for (const foreground of [
          '--oj-text',
          '--oj-text-muted',
          '--oj-text-soft',
        ])
          for (const background of [
            '--oj-bg',
            '--oj-bg-elevated',
            '--oj-surface',
            '--oj-surface-hover',
            '--oj-surface-active',
          ])
            check(theme, accent, foreground, background, 4.5);
        for (const foreground of ['--oj-field-text', '--oj-field-placeholder'])
          check(theme, accent, foreground, '--oj-field-bg', 4.5);
        check(
          theme,
          accent,
          '--oj-field-readonly-text',
          '--oj-field-readonly-bg',
          4.5,
        );
        check(theme, accent, '--oj-field-border', '--oj-field-bg', 3);
        check(theme, accent, '--oj-selection-text', '--oj-selection-bg', 4.5);
        check(theme, accent, '--oj-focus-color', '--oj-bg', 3);
        check(theme, accent, '--oj-focus-color', '--oj-surface', 3);
        check(theme, accent, '--oj-accent-indicator', '--oj-surface-active', 3);
        for (const status of ['success', 'warning', 'danger', 'info'])
          check(
            theme,
            accent,
            '--oj-' + status,
            '--oj-' + status + '-soft',
            4.5,
          );
      }
    }
    probe.remove();
    return failures;
  });
  expect(failures).toEqual([]);
});

test('the classic bootstrap supports a matching custom storage key and explicit fallback before body content', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('oj-bootstrap-seeded')) {
      localStorage.setItem('oj-example-theme', 'light');
      localStorage.setItem('oj-theme', 'dark');
      sessionStorage.setItem('oj-bootstrap-seeded', 'true');
    }
  });
  await page.route('**/tests/theme.html', async (route) => {
    const source = await readFile(
      new URL('../theme.html', import.meta.url),
      'utf8',
    );
    const body = source
      .replace(
        'src="/dist/theme-init.js"',
        'src="/dist/theme-init.js" data-oj-theme-storage-key="oj-example-theme" data-oj-theme-default="dark"',
      )
      .replace(
        'oj.initTheme();',
        "oj.initTheme(undefined, { storageKey: 'oj-example-theme', defaultTheme: 'dark' });",
      );
    await route.fulfill({ status: 200, contentType: 'text/html', body });
  });
  await page.goto('/tests/theme.html');
  await page.waitForFunction(
    () => !!window.cleanupTheme && !!window.themeAtFirstFrame,
  );
  expect(
    await page.evaluate(() => ({
      body: window.themeAtBody,
      frame: window.themeAtFirstFrame,
      history: window.themeStartupHistory,
    })),
  ).toEqual({ body: 'light', frame: 'light', history: ['light'] });
  await page.locator('#theme-toggle-one').click();
  expect(
    await page.evaluate(() => localStorage.getItem('oj-example-theme')),
  ).toBe('dark');
  await page.reload();
  await page.waitForFunction(() => !!window.cleanupTheme);
  expect(await page.evaluate(() => window.themeAtBody)).toBe('dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await page.evaluate(() => localStorage.removeItem('oj-example-theme'));
  await page.reload();
  await page.waitForFunction(() => !!window.cleanupTheme);
  expect(await page.evaluate(() => window.themeAtBody)).toBe('dark');
});
