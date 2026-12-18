import { expect, test } from '@playwright/test';

// Expected public product colors come from the release requirements, so this
// acceptance check is independent of the preset resolver under test.
const products = [
  {
    title: 'Pitchary',
    dark: '#4D8DFF',
    light: '#4D8DFF',
    rgb: 'rgb(77, 141, 255)',
  },
  {
    title: 'NO BULLSHIT RSS',
    dark: '#FEDD3E',
    light: '#FEDD3E',
    rgb: 'rgb(254, 221, 62)',
  },
  {
    title: 'PineFetch',
    dark: '#5AF4D4',
    light: '#007D68',
    rgb: { dark: 'rgb(90, 244, 212)', light: 'rgb(0, 125, 104)' },
  },
  {
    title: 'BulkPixel',
    dark: '#22C55E',
    light: '#22C55E',
    rgb: 'rgb(34, 197, 94)',
  },
];
const accentToolbar = (page) =>
  page.getByRole('button', {
    name: /^Product accent: only --oj-accent changes /,
  });
const themeToolbar = (page) =>
  page.getByRole('button', { name: /^Light or dark appearance / });

async function selectAccent(page, title, keyboard = false) {
  const toolbar = accentToolbar(page);
  if (keyboard) {
    await toolbar.focus();
    await toolbar.press('Space');
    const list = page.getByRole('listbox');
    await expect(list).toBeVisible();
    const option = list.getByRole('option', { name: title, exact: true });
    const count = await list.getByRole('option').count();
    for (let index = 0; index < count; index += 1) {
      if (await option.evaluate((node) => node === document.activeElement))
        break;
      await page.keyboard.press('ArrowDown');
    }
    await expect(option).toBeFocused();
    await page.keyboard.press('Enter');
  } else {
    await toolbar.click();
    await page.getByRole('option', { name: title, exact: true }).click();
  }
  await expect(toolbar).toHaveAccessibleName(
    `Product accent: only --oj-accent changes ${title}`,
  );
  // The manager updates the URL after the canvas changes. In WebKit that
  // navigation can close the next listbox if we open it too early.
  const accent = title.toLowerCase().replaceAll(' ', '-');
  await expect(page).toHaveURL((url) => {
    const globals = url.searchParams.get('globals') ?? '';
    return accent === 'bulkpixel'
      ? !globals.includes('accent:')
      : globals.includes(`accent:${accent}`);
  });
}

async function selectTheme(page, theme) {
  await themeToolbar(page).click();
  await page
    .getByRole('option', {
      name: theme === 'light' ? 'Light' : 'Dark',
      exact: true,
    })
    .click();
  await expect(page).toHaveURL((url) => {
    const globals = url.searchParams.get('globals') ?? '';
    return theme === 'dark'
      ? !globals.includes('theme:')
      : globals.includes(`theme:${theme}`);
  });
}

async function expectAccent(wrapper, component, color) {
  const expected = color.toLowerCase();
  await expect
    .poll(() =>
      wrapper.evaluate((node) =>
        getComputedStyle(node)
          .getPropertyValue('--oj-accent')
          .trim()
          .toLowerCase(),
      ),
    )
    .toBe(expected);
  await expect
    .poll(() =>
      component.evaluate((node) =>
        getComputedStyle(node)
          .getPropertyValue('--oj-accent')
          .trim()
          .toLowerCase(),
      ),
    )
    .toBe(expected);
}

async function semanticColors(wrapper) {
  return wrapper.evaluate((node) => {
    const style = getComputedStyle(node);
    return {
      tokens: ['--oj-success', '--oj-warning', '--oj-danger', '--oj-info'].map(
        (token) => style.getPropertyValue(token).trim(),
      ),
      danger: getComputedStyle(node.querySelector('.oj-status-danger')).color,
    };
  });
}

async function openHeaderStory(page) {
  // Storybook 11 virtualizes sidebar rows. Search keeps the navigation inside
  // the manager (and retains its globals) without depending on rendered rows.
  await page
    .getByRole('searchbox', { name: 'Search for components', exact: true })
    .fill('AppHeader Navigation');
  await page
    .getByRole('option', { name: /Navigation.*Patterns.*AppHeader/ })
    .click();
}

test('all four product choices recolor the story and its controls while status colors remain independent in each theme', async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.goto(
    '/storybook-static/?path=/story/foundations-accent--derived&globals=theme:dark',
  );
  const canvas = page.frameLocator('#storybook-preview-iframe');
  const wrapper = canvas.locator('.oj-story-wrapper');
  const primary = wrapper.locator('.oj-button-primary').first();
  await expect(primary).toBeVisible();
  for (const theme of ['dark', 'light']) {
    if (theme === 'light') await selectTheme(page, theme);
    await expect(wrapper).toHaveAttribute('data-oj-theme', theme);
    const baseline = await semanticColors(wrapper);
    for (const product of products) {
      await test.step(`${product.title} in ${theme}`, async () => {
        await selectAccent(page, product.title, product.title === 'Pitchary');
        await expectAccent(wrapper, primary, product[theme]);
        await expect(primary).toHaveCSS(
          'background-color',
          typeof product.rgb === 'string' ? product.rgb : product.rgb[theme],
        );
        expect(await semanticColors(wrapper)).toEqual(baseline);
      });
    }
  }
  await selectAccent(page, 'PineFetch');
  await openHeaderStory(page);
  const current = wrapper.locator('.oj-nav-link[aria-current="page"]');
  await expect(wrapper.locator('.oj-app-header')).toBeVisible();
  await expect(accentToolbar(page)).toHaveAccessibleName(
    'Product accent: only --oj-accent changes PineFetch',
  );
  await expect(wrapper).toHaveAttribute('data-oj-theme', 'light');
  await expectAccent(wrapper, current, '#007D68');
});

test('PineFetch resolves its light and dark accents through both theme controls without replacing canvas nodes or losing toggle focus', async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.goto(
    '/storybook-static/?path=/story/patterns-appheader--navigation&globals=theme:dark',
  );
  const canvas = page.frameLocator('#storybook-preview-iframe');
  const wrapper = canvas.locator('.oj-story-wrapper');
  const header = wrapper.locator('.oj-app-header');
  const toggle = canvas.getByRole('button', {
    name: 'Dark theme',
    exact: true,
  });
  const current = header.locator('.oj-nav-link[aria-current="page"]');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await selectAccent(page, 'PineFetch', true);
  await expectAccent(wrapper, current, '#5AF4D4');
  const originalWrapper = await wrapper.elementHandle();
  const originalHeader = await header.elementHandle();
  const originalToggle = await toggle.elementHandle();
  const originalLink = await current.elementHandle();
  const assertNodes = async () => {
    for (const [locator, original] of [
      [wrapper, originalWrapper],
      [header, originalHeader],
      [toggle, originalToggle],
      [current, originalLink],
    ])
      expect(
        await locator.evaluate((node, before) => node === before, original),
      ).toBe(true);
  };
  await selectTheme(page, 'light');
  await expect(wrapper).toHaveAttribute('data-oj-theme', 'light');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expectAccent(wrapper, current, '#007D68');
  await assertNodes();
  await toggle.focus();
  await toggle.press('Space');
  await expect(wrapper).toHaveAttribute('data-oj-theme', 'dark');
  await expect(themeToolbar(page)).toHaveAccessibleName(
    'Light or dark appearance Dark',
  );
  await expectAccent(wrapper, current, '#5AF4D4');
  await expect(toggle).toBeFocused();
  await assertNodes();
  await toggle.press('Space');
  await expect(wrapper).toHaveAttribute('data-oj-theme', 'light');
  await expect(themeToolbar(page)).toHaveAccessibleName(
    'Light or dark appearance Light',
  );
  await expectAccent(wrapper, current, '#007D68');
  await expect(toggle).toBeFocused();
  await assertNodes();
  await expect(accentToolbar(page)).toHaveAccessibleName(
    'Product accent: only --oj-accent changes PineFetch',
  );
});
