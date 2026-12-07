import { expect, test } from '@playwright/test';

const toggles = (page) =>
  page.getByRole('button', { name: 'Dark theme', exact: true });

async function openTheme(page, colorScheme = 'light') {
  await page.emulateMedia({ colorScheme });
  await page.goto('/tests/theme.html');
  await page.waitForFunction(() => !!window.cleanupTheme);
  await page.evaluate(() => document.fonts.ready);
}

async function expectTheme(page, theme) {
  await expect(page.locator('html')).toHaveAttribute('data-oj-theme', theme);
  for (const button of await toggles(page).all()) {
    await expect(button).toHaveAttribute(
      'aria-pressed',
      String(theme === 'dark'),
    );
    await expect(
      button.locator(`[data-oj-theme-icon="${theme}"]`),
    ).toBeVisible();
    await expect(
      button.locator(
        `[data-oj-theme-icon="${theme === 'dark' ? 'light' : 'dark'}"]`,
      ),
    ).toBeHidden();
  }
}

async function seedPreference(page, value) {
  await page.goto('/tests/fixtures.html');
  await page.evaluate(
    (choice) => localStorage.setItem('oj-theme', choice),
    value,
  );
}

test('native theme buttons synchronize icons, pressed state, keyboard activation and focus', async ({
  page,
}, testInfo) => {
  await openTheme(page, 'light');
  await expect(toggles(page)).toHaveCount(2);
  await expectTheme(page, 'light');
  await page.screenshot({
    path: testInfo.outputPath('theme-light.png'),
    animations: 'disabled',
  });
  const first = page.locator('#theme-toggle-one');
  const second = page.locator('#theme-toggle-two');
  await first.focus();
  await first.press('Space');
  await expectTheme(page, 'dark');
  await expect(first).toBeFocused();
  await page.screenshot({
    path: testInfo.outputPath('theme-dark.png'),
    animations: 'disabled',
  });
  expect(
    await first.evaluate((node) => getComputedStyle(node).outlineStyle),
  ).not.toBe('none');
  await second.focus();
  await second.press('Enter');
  await expectTheme(page, 'light');
  await expect(second).toBeFocused();
  expect(await page.evaluate(() => localStorage.getItem('oj-theme'))).toBe(
    'light',
  );
  for (const icon of await toggles(page).locator('i').all())
    await expect(icon).toHaveAttribute('aria-hidden', 'true');
});

test('saved choices are applied by the classic bootstrap before the body and first frame, then survive reload', async ({
  page,
}) => {
  await seedPreference(page, 'light');
  await openTheme(page, 'dark');
  await expectTheme(page, 'light');
  expect(await page.evaluate(() => window.themeAtBody)).toBe('light');
  await expect
    .poll(() => page.evaluate(() => window.themeAtFirstFrame))
    .toBe('light');
  await page.locator('#theme-toggle-one').click();
  await expectTheme(page, 'dark');
  expect(await page.evaluate(() => localStorage.getItem('oj-theme'))).toBe(
    'dark',
  );
  await page.reload();
  await page.waitForFunction(() => !!window.cleanupTheme);
  await expectTheme(page, 'dark');
  expect(await page.evaluate(() => window.themeAtBody)).toBe('dark');
  await expect
    .poll(() => page.evaluate(() => window.themeAtFirstFrame))
    .toBe('dark');
});

test('without a saved choice the system preference stays live until the user chooses', async ({
  page,
}) => {
  await openTheme(page, 'light');
  await expectTheme(page, 'light');
  expect(await page.evaluate(() => localStorage.getItem('oj-theme'))).toBe(
    null,
  );
  await page.emulateMedia({ colorScheme: 'dark' });
  await expectTheme(page, 'dark');
  expect(await page.evaluate(() => localStorage.getItem('oj-theme'))).toBe(
    null,
  );
  await page.locator('#theme-toggle-two').click();
  await expectTheme(page, 'light');
  await page.emulateMedia({ colorScheme: 'light' });
  await page.emulateMedia({ colorScheme: 'dark' });
  await expectTheme(page, 'light');
  expect(await page.evaluate(() => localStorage.getItem('oj-theme'))).toBe(
    'light',
  );
});

test('invalid saved values use the system preference without an initial wrong-theme frame', async ({
  page,
}) => {
  await seedPreference(page, 'unexpected');
  await openTheme(page, 'light');
  await expectTheme(page, 'light');
  expect(await page.evaluate(() => window.themeAtBody)).toBe('light');
  await expect
    .poll(() => page.evaluate(() => window.themeAtFirstFrame))
    .toBe('light');
  await page.locator('#theme-toggle-one').click();
  expect(await page.evaluate(() => localStorage.getItem('oj-theme'))).toBe(
    'dark',
  );
});

test('blocked storage still allows synchronized theme changes without script errors', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    for (const name of ['getItem', 'setItem'])
      Object.defineProperty(Storage.prototype, name, {
        configurable: true,
        value() {
          throw new DOMException('Storage is unavailable', 'SecurityError');
        },
      });
  });
  await openTheme(page, 'light');
  await expectTheme(page, 'light');
  await page.locator('#theme-toggle-one').click();
  await expectTheme(page, 'dark');
  expect(errors).toEqual([]);
});

test('the same saved preference synchronizes between two open app windows', async ({
  page,
  context,
}) => {
  await openTheme(page, 'light');
  const other = await context.newPage();
  try {
    await openTheme(other, 'light');
    await page.locator('#theme-toggle-one').click();
    await expectTheme(page, 'dark');
    await expectTheme(other, 'dark');
    await other.locator('#theme-toggle-two').click();
    await expectTheme(other, 'light');
    await expectTheme(page, 'light');
    await page.evaluate(() => localStorage.removeItem('oj-theme'));
    await expectTheme(other, 'light');
    await other.emulateMedia({ colorScheme: 'dark' });
    await expectTheme(other, 'dark');
  } finally {
    await other.close();
  }
});

test('theme changes retain product accents and semantic status colors remain independent of branding', async ({
  page,
}) => {
  await openTheme(page, 'light');
  await page.evaluate(() => {
    document.documentElement.style.setProperty('--oj-accent', '#5af4d4');
    const badge = document.createElement('span');
    badge.id = 'theme-status';
    badge.className = 'oj-badge oj-badge-danger';
    badge.textContent = 'Failed';
    document.querySelector('main').append(badge);
  });
  for (const theme of ['light', 'dark']) {
    await expectTheme(page, theme);
    const status = await page
      .locator('#theme-status')
      .evaluate((node) => getComputedStyle(node).color);
    await page.evaluate(() =>
      document.documentElement.style.setProperty('--oj-accent', '#4d8dff'),
    );
    expect(
      await page
        .locator('#theme-status')
        .evaluate((node) => getComputedStyle(node).color),
    ).toBe(status);
    await page.evaluate(() =>
      document.documentElement.style.setProperty('--oj-accent', '#5af4d4'),
    );
    await page.locator('#theme-toggle-one').click();
    expect(
      await page.evaluate(() =>
        document.documentElement.style.getPropertyValue('--oj-accent'),
      ),
    ).toBe('#5af4d4');
  }
});

test('nested explicit scopes use isolated controllers without changing the enclosing app', async ({
  page,
}) => {
  await openTheme(page, 'light');
  await page.evaluate(() => {
    const outer = document.createElement('section');
    outer.id = 'outer-theme';
    outer.className = 'oj-root oj-panel';
    outer.innerHTML = `<button class="oj-icon-button oj-theme-toggle" type="button" data-oj-theme-toggle aria-label="Outer dark theme" aria-pressed="false"><i class="fa-solid fa-sun" data-oj-theme-icon="light" aria-hidden="true"></i><i class="fa-solid fa-moon" data-oj-theme-icon="dark" aria-hidden="true"></i></button>
      <section id="inner-theme" class="oj-root oj-panel" data-oj-theme="light"><button class="oj-icon-button oj-theme-toggle" type="button" data-oj-theme-toggle aria-label="Inner dark theme" aria-pressed="false"><i class="fa-solid fa-sun" data-oj-theme-icon="light" aria-hidden="true"></i><i class="fa-solid fa-moon" data-oj-theme-icon="dark" aria-hidden="true"></i></button></section>`;
    document.querySelector('main').append(outer);
    window.outerThemeCleanup = window.oj.initTheme(outer, {
      storageKey: null,
      defaultTheme: 'dark',
    });
    window.innerThemeCleanup = window.oj.initTheme(
      outer.querySelector('#inner-theme'),
      { storageKey: null, defaultTheme: 'light' },
    );
  });
  const outer = page.locator('#outer-theme');
  const inner = page.locator('#inner-theme');
  await expect(outer).toHaveAttribute('data-oj-theme', 'dark');
  await expect(inner).toHaveAttribute('data-oj-theme', 'light');
  await page
    .getByRole('button', { name: 'Outer dark theme', exact: true })
    .click();
  await expect(outer).toHaveAttribute('data-oj-theme', 'light');
  await expect(inner).toHaveAttribute('data-oj-theme', 'light');
  await page
    .getByRole('button', { name: 'Inner dark theme', exact: true })
    .click();
  await expect(inner).toHaveAttribute('data-oj-theme', 'dark');
  await expect(outer).toHaveAttribute('data-oj-theme', 'light');
  await expect(page.locator('html')).toHaveAttribute('data-oj-theme', 'light');
  expect(await page.evaluate(() => localStorage.getItem('oj-theme'))).toBe(
    null,
  );
  await page.evaluate(() => {
    window.innerThemeCleanup();
    window.outerThemeCleanup();
  });
});

test('same-window controllers share a saved key while isolated scopes and removed declarations retain ownership', async ({
  page,
}) => {
  await openTheme(page, 'light');
  await page.evaluate(() => {
    const host = document.createElement('section');
    host.innerHTML = ['shared-one', 'shared-two', 'isolated']
      .map(
        (name) =>
          `<section class="oj-root oj-panel" id="${name}" data-oj-theme="light"><button class="oj-icon-button oj-theme-toggle" data-oj-theme-toggle aria-label="${name} dark theme"><i class="fa-solid fa-sun" data-oj-theme-icon="light" aria-hidden="true"></i><i class="fa-solid fa-moon" data-oj-theme-icon="dark" aria-hidden="true"></i></button></section>`,
      )
      .join('');
    document.querySelector('main').append(host);
    window.sharedThemeCleanups = ['shared-one', 'shared-two', 'isolated'].map(
      (name) =>
        window.oj.initTheme(host.querySelector(`[id="${name}"]`), {
          storageKey: name === 'isolated' ? null : 'oj-shared-theme',
          defaultTheme: 'light',
        }),
    );
  });
  const first = page.getByRole('button', { name: 'shared-one dark theme' });
  const second = page.getByRole('button', { name: 'shared-two dark theme' });
  const isolated = page.getByRole('button', { name: 'isolated dark theme' });
  await first.click();
  await expect(page.locator('#shared-one')).toHaveAttribute(
    'data-oj-theme',
    'dark',
  );
  await expect(page.locator('#shared-two')).toHaveAttribute(
    'data-oj-theme',
    'dark',
  );
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  await expect(second).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#isolated')).toHaveAttribute(
    'data-oj-theme',
    'light',
  );
  await isolated.click();
  await first.click();
  await expect(page.locator('#shared-one')).toHaveAttribute(
    'data-oj-theme',
    'light',
  );
  await expect(page.locator('#shared-two')).toHaveAttribute(
    'data-oj-theme',
    'light',
  );
  await expect(page.locator('#isolated')).toHaveAttribute(
    'data-oj-theme',
    'dark',
  );
  expect(
    await page.evaluate(() => localStorage.getItem('oj-shared-theme')),
  ).toBe('light');
  expect(await page.evaluate(() => localStorage.getItem('oj-theme'))).toBe(
    null,
  );
  await expect(second).toHaveAttribute('type', 'button');
  await second.evaluate((node) => node.removeAttribute('data-oj-theme-toggle'));
  await expect(second).not.toHaveAttribute('aria-pressed');
  await expect(second).not.toHaveAttribute('type');
  await second.click();
  await expect(page.locator('#shared-one')).toHaveAttribute(
    'data-oj-theme',
    'light',
  );
  await expect(page.locator('#shared-two')).toHaveAttribute(
    'data-oj-theme',
    'light',
  );
  await page.evaluate(() =>
    window.sharedThemeCleanups.reverse().forEach((cleanup) => cleanup()),
  );
});

test('cleanup releases only the owning controller and leaves the chosen scheme in place', async ({
  page,
}) => {
  await openTheme(page, 'dark');
  await expectTheme(page, 'dark');
  await page.evaluate(() => {
    const noOpCleanup = window.oj.initTheme();
    noOpCleanup();
  });
  await page.locator('#theme-toggle-one').click();
  await expectTheme(page, 'light');
  await page.evaluate(() => window.cleanupTheme());
  await page.locator('#theme-toggle-one').click();
  await expect(page.locator('html')).toHaveAttribute('data-oj-theme', 'light');
  await page.evaluate(() => {
    window.cleanupTheme = window.oj.initTheme();
  });
  await page.locator('#theme-toggle-two').click();
  await expectTheme(page, 'dark');
});
