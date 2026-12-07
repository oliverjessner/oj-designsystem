import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { PRODUCT_ACCENTS, resolveAccent } from '../../.storybook/accents.js';

const products = {
  bulkpixel: {
    appName: 'BulkPixel',
    version: '3.2.1',
    logo: '/stories/assets/about/bulkpixel.png',
  },
  pitchary: {
    appName: 'Pitchary',
    version: '1.1.0',
    logo: '/stories/assets/about/pitchary.png',
  },
  'no-bullshit-rss': {
    appName: 'NO BULLSHIT RSS',
    version: '2.2.0',
    logo: '/stories/assets/about/no-bullshit-rss.png',
  },
  pinefetch: {
    appName: 'PineFetch',
    version: '3.2.3',
    logo: '/stories/assets/about/pinefetch.png',
  },
};

const complete = {
  appName: 'Local workspace',
  logo: '/stories/assets/about/bulkpixel.png',
  version: '1.2.3',
  description: 'Application details supplied by the host.',
  author: 'Oliver Jessner',
  license: 'Example license metadata',
  website: 'https://example.com/application',
  sourceCode: 'https://example.com/application/source',
};

test.beforeEach(async ({ page }) => {
  await page.goto('/tests/fixtures.html');
  await page.waitForFunction(() => !!window.oj);
  await page.evaluate(() => document.fonts.ready);
});

async function mount(page, config = complete, mode = 'success') {
  await page.evaluate(
    ({ config: values, mode: behavior }) => {
      window.about?.dispose();
      window.cleanupOJ();
      const main = document.querySelector('main');
      main.replaceChildren();
      const form = document.createElement('form');
      form.className = 'oj-stack';
      const before = document.createElement('input');
      before.id = 'before-about';
      before.className = 'oj-input';
      before.setAttribute('aria-label', 'Before external actions');
      const after = document.createElement('input');
      after.id = 'after-about';
      after.className = 'oj-input';
      after.setAttribute('aria-label', 'After external actions');
      window.aboutCalls = [];
      window.aboutErrors = [];
      window.aboutSubmits = 0;
      window.aboutNativeOpens = 0;
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        window.aboutSubmits += 1;
      });
      window.open = () => {
        window.aboutNativeOpens += 1;
        throw new Error('Native window opening is not part of this fixture');
      };
      window.about = window.oj.createAboutPanel({
        ...values,
        onOpenExternal(url) {
          window.aboutCalls.push(url);
          if (behavior === 'throw') throw new Error('The host opener failed');
          if (behavior === 'reject')
            return Promise.reject(new Error('The host opener rejected'));
        },
      });
      window.about.node.addEventListener('oj:openerror', (event) => {
        window.aboutErrors.push({
          url: event.detail.url,
          message: event.detail.error.message,
        });
      });
      form.append(before, window.about.node, after);
      main.append(form);
    },
    { config, mode },
  );
}

const panel = (page) => page.locator('.oj-about-panel');

async function tabToNextAction(page, first, second, browserName) {
  await first.focus();
  await page.keyboard.press('Tab');
  if (
    browserName === 'webkit' &&
    !(await second.evaluate((node) => node === document.activeElement))
  ) {
    // macOS Safari may omit buttons from plain Tab order; its native
    // Option+Tab command includes them without changing system preferences.
    await expect(page.locator('#after-about')).toBeFocused();
    await first.focus();
    await page.keyboard.press('Alt+Tab');
  }
  await expect(second).toBeFocused();
}

test('native external actions use only the host callback with keyboard activation and no navigation', async ({
  page,
  browserName,
}) => {
  await mount(page);
  const initialURL = page.url();
  const website = panel(page).getByRole('button', {
    name: 'Website',
    exact: true,
  });
  const source = panel(page).getByRole('button', {
    name: 'Source code',
    exact: true,
  });
  await expect(panel(page).locator('a')).toHaveCount(0);
  await expect(website).toHaveAttribute('type', 'button');
  await expect(source).toHaveAttribute('type', 'button');
  await website.focus();
  await website.press('Enter');
  await expect(website).toBeFocused();
  expect(
    await website.evaluate((node) => getComputedStyle(node).outlineStyle),
  ).not.toBe('none');
  await tabToNextAction(page, website, source, browserName);
  await source.press('Space');
  await expect(source).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#after-about')).toBeFocused();
  expect(await page.evaluate(() => window.aboutCalls)).toEqual([
    complete.website,
    complete.sourceCode,
  ]);
  expect(await page.evaluate(() => window.aboutSubmits)).toBe(0);
  expect(await page.evaluate(() => window.aboutNativeOpens)).toBe(0);
  expect(page.url()).toBe(initialURL);
});

test('omitted, null and blank fields produce no empty metadata, image or actions', async ({
  page,
}) => {
  await mount(page, {
    appName: '  Minimal tool  ',
    logo: '',
    version: ' ',
    description: null,
    author: null,
    license: '',
    website: ' ',
    sourceCode: null,
  });
  await expect(
    panel(page).getByRole('heading', { name: 'Minimal tool', level: 2 }),
  ).toBeVisible();
  await expect(
    panel(page).locator(
      'img, dl, button, .oj-about-panel-description, .oj-about-panel-actions',
    ),
  ).toHaveCount(0);
  await mount(page, {
    appName: 'Version only',
    version: '1.0.0',
    headingLevel: 3,
  });
  await expect(
    panel(page).getByRole('heading', { name: 'Version only', level: 3 }),
  ).toBeVisible();
  await expect(panel(page).locator('dt')).toHaveText('Version');
  await expect(panel(page).locator('dd')).toHaveText('1.0.0');
  await expect(panel(page).locator('.oj-about-panel-version')).toHaveClass(
    /oj-badge/,
  );
});

test('untrusted metadata and action labels render literally, and invalid action URLs are rejected', async ({
  page,
}) => {
  const literal =
    '<img src=x onerror="window.aboutExecuted=true"> & <script>window.aboutExecuted=true</script>';
  await mount(page, {
    appName: literal,
    version: literal,
    description: literal,
    author: literal,
    license: literal,
    website: complete.website,
    labels: {
      website: literal,
      version: literal,
      author: literal,
      license: literal,
    },
  });
  await expect(
    panel(page).getByRole('heading', { name: literal, exact: true }),
  ).toBeVisible();
  await expect(
    panel(page).getByRole('button', { name: literal, exact: true }),
  ).toBeVisible();
  await expect(panel(page).locator('img, script')).toHaveCount(0);
  expect(await page.evaluate(() => window.aboutExecuted)).toBe(undefined);
  expect(
    await page.evaluate(
      (urls) =>
        urls.map((website) => {
          try {
            window.oj.createAboutPanel({
              appName: 'URL validation',
              website,
              onOpenExternal() {},
            });
            return 'accepted';
          } catch (error) {
            return error.name;
          }
        }),
      [
        'javascript:alert(1)',
        'data:text/html,example',
        '/relative-path',
        'file:///tmp/application',
        'https://',
      ],
    ),
  ).toEqual(Array(5).fill('TypeError'));
  expect(await page.evaluate(() => window.aboutCalls)).toEqual([]);
});

test('long names, metadata and localized button labels wrap at 240px and 320px in both themes', async ({
  page,
}) => {
  const long = 'LongUnbrokenApplicationMetadata'.repeat(7);
  for (const theme of ['light', 'dark']) {
    await page
      .locator('html')
      .evaluate(
        (node, value) => node.setAttribute('data-oj-theme', value),
        theme,
      );
    for (const width of [240, 320]) {
      await page.setViewportSize({ width, height: 800 });
      await mount(page, {
        ...complete,
        appName: long,
        description: `${long} ${long}`,
        author: long,
        license: long,
        version: long,
        labels: { website: long, sourceCode: long },
      });
      await expect(panel(page).getByRole('heading')).toHaveText(long);
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <=
            document.documentElement.clientWidth + 1,
        ),
      ).toBe(true);
      for (const item of await panel(page)
        .locator('h2, p, dt, dd, button')
        .all()) {
        const box = await item.boundingBox();
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(width + 1);
        expect(
          await item.evaluate(
            (node) => node.scrollWidth <= node.clientWidth + 1,
          ),
        ).toBe(true);
      }
    }
  }
});

test('application details remain readable at 200 percent text size in a 320px window', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.locator('html').evaluate((node) => {
    node.style.fontSize = '200%';
    node.setAttribute('data-oj-theme', 'light');
  });
  await mount(page, {
    ...complete,
    appName: 'A longer application name at enlarged text size',
    author: 'The application maintainer or organization',
    labels: {
      website: 'Open application website',
      sourceCode: 'View source code repository',
    },
  });
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth + 1,
    ),
  ).toBe(true);
  for (const item of await panel(page).locator('h2, p, dt, dd, button').all()) {
    const box = await item.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(321);
    expect(
      await item.evaluate((node) => node.scrollWidth <= node.clientWidth + 1),
    ).toBe(true);
  }
  await panel(page)
    .getByRole('button', { name: 'Open application website' })
    .focus();
  await page.keyboard.press('Space');
  expect(await page.evaluate(() => window.aboutCalls)).toEqual([
    complete.website,
  ]);
});

for (const theme of ['light', 'dark']) {
  test(`all four product panels inherit the ${theme} theme, product accent and pass WCAG checks`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width: 900, height: 800 });
    for (const product of PRODUCT_ACCENTS) {
      await page.locator('html').evaluate(
        (node, values) => {
          node.setAttribute('data-oj-theme', values.theme);
          node.style.setProperty('--oj-accent', values.accent);
        },
        { theme, accent: resolveAccent(product.value, theme) },
      );
      await mount(page, {
        ...complete,
        ...products[product.value],
        license: null,
      });
      await expect(
        panel(page).getByRole('heading', { name: product.title, exact: true }),
      ).toBeVisible();
      const logo = await panel(page).locator('img').boundingBox();
      expect(logo.width).toBeCloseTo(64, 2);
      expect(logo.height).toBeCloseTo(64, 2);
      expect(
        await panel(page).evaluate((node) =>
          getComputedStyle(node)
            .getPropertyValue('--oj-accent')
            .trim()
            .toUpperCase(),
        ),
      ).toBe(resolveAccent(product.value, theme));
      const scan = await new AxeBuilder({ page })
        .include('.oj-about-panel')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(scan.violations).toEqual([]);
      await panel(page).screenshot({
        path: testInfo.outputPath(`${product.value}-${theme}.png`),
        animations: 'disabled',
      });
    }
  });
}

test('host opener failures are reported without unhandled errors and disposal releases the owned actions', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  for (const behavior of ['throw', 'reject']) {
    await mount(page, complete, behavior);
    await panel(page)
      .getByRole('button', { name: 'Website', exact: true })
      .click();
    await expect
      .poll(() => page.evaluate(() => window.aboutErrors))
      .toEqual([
        {
          url: complete.website,
          message:
            behavior === 'throw'
              ? 'The host opener failed'
              : 'The host opener rejected',
        },
      ]);
    await page.evaluate(() => {
      window.about.dispose();
      window.about.dispose();
    });
    await panel(page)
      .getByRole('button', { name: 'Source code', exact: true })
      .click();
    expect(await page.evaluate(() => window.aboutCalls)).toEqual([
      complete.website,
    ]);
    expect(await page.evaluate(() => window.aboutErrors)).toHaveLength(1);
  }
  expect(errors).toEqual([]);
  expect(await page.evaluate(() => window.aboutNativeOpens)).toBe(0);
});
