import { expect, test } from '@playwright/test';

test('the Storybook theme toolbar and AppHeader toggle share state while preserving canvas focus and nodes', async ({
  page,
}) => {
  await page.goto(
    '/storybook-static/?path=/story/patterns-appheader--navigation&globals=theme:dark',
  );
  const canvas = page.frameLocator('#storybook-preview-iframe');
  const wrapper = canvas.locator('.oj-story-wrapper');
  const toggle = canvas.getByRole('button', {
    name: 'Dark theme',
    exact: true,
  });
  await expect(wrapper).toHaveAttribute('data-oj-theme', 'dark');
  await expect(page).toHaveTitle(/oliDesignsystem/);
  await expect(
    page.getByRole('link', { name: 'oliDesignsystem' }),
  ).toHaveAttribute('href', 'https://github.com/oliverjessner/oliDesignsystem');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  const original = await toggle.elementHandle();
  await toggle.focus();
  await toggle.press('Space');
  await expect(wrapper).toHaveAttribute('data-oj-theme', 'light');
  await expect(
    page.getByRole('button', {
      name: 'Light or dark appearance Light',
      exact: true,
    }),
  ).toBeVisible();
  await expect(toggle).toBeFocused();
  expect(
    await toggle.evaluate((node, before) => node === before, original),
  ).toBe(true);
  await page
    .getByRole('button', {
      name: 'Light or dark appearance Light',
      exact: true,
    })
    .click();
  await page.getByText('Dark', { exact: true }).click();
  await expect(wrapper).toHaveAttribute('data-oj-theme', 'dark');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  expect(
    await toggle.evaluate((node, before) => node === before, original),
  ).toBe(true);
});
