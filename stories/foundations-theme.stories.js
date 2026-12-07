import { expect, userEvent, within, waitFor } from 'storybook/test';
import { story, icon } from './helpers.js';

export default { title: 'Foundations/Theme' };

const sample = (
  theme,
) => `<section class="oj-root oj-panel oj-stack" data-oj-theme="${theme}">
  <h2 class="oj-heading-2">${theme === 'light' ? 'Light' : 'Dark'} theme</h2>
  <p>Shared surfaces, readable text and independent status colors use the same component markup.</p>
  <div class="oj-toolbar">
    <button class="oj-button oj-button-primary" type="button">Save changes</button>
    <button class="oj-button oj-button-secondary" type="button">Cancel</button>
    <span class="oj-badge oj-badge-success">Ready</span>
    <span class="oj-badge oj-badge-warning">Review</span>
    <span class="oj-badge oj-badge-danger">Failed</span>
  </div>
  <div class="oj-field">
    <label class="oj-label" for="${theme}-theme-name">Project name</label>
    <input class="oj-input" id="${theme}-theme-name" placeholder="Choose a name" />
    <p class="oj-helper">Form fields and supporting text follow the same theme scope.</p>
  </div>
  <div class="oj-alert oj-alert-info">${icon('circle-info')} Local changes are ready to review.</div>
</section>`;

const toggle = `<button class="oj-icon-button oj-theme-toggle" type="button"
  data-oj-theme-toggle aria-label="Dark theme" aria-pressed="false">
  <i class="fa-solid fa-sun" data-oj-theme-icon="light" aria-hidden="true"></i>
  <i class="fa-solid fa-moon" data-oj-theme-icon="dark" aria-hidden="true"></i>
</button>`;

export const Light = story(
  sample('light'),
  'An explicit light scope uses the current app accent and the shared semantic tokens.',
);

export const Dark = story(
  sample('dark'),
  'An explicit dark scope uses the same component classes and product accent.',
);

export const Toggle = story(
  `<section class="oj-panel oj-stack">
    <div class="oj-toolbar"><h2 class="oj-heading-2">Appearance</h2>${toggle}</div>
    <p>Both buttons control this story's theme. Their icons and pressed state stay synchronized.</p>
    <div class="oj-toolbar"><span>Another place for the same control</span>${toggle}</div>
    <div class="oj-field"><label class="oj-label" for="theme-toggle-example">Project name</label><input class="oj-input" id="theme-toggle-example" value="Shared workspace" /></div>
    <div class="oj-toolbar"><button class="oj-button oj-button-primary" type="button">Save changes</button><span class="oj-badge oj-badge-success">Ready</span></div>
  </section>`,
  'Enter or Space switches the theme. Storybook uses an isolated controller without changing your saved app preference.',
);

Toggle.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const buttons = canvas.getAllByRole('button', { name: 'Dark theme' });
  await waitFor(() =>
    expect(buttons[0]).toHaveAttribute(
      'aria-pressed',
      buttons[1].getAttribute('aria-pressed'),
    ),
  );
  const initial = buttons[0].getAttribute('aria-pressed');
  await userEvent.click(buttons[0]);
  for (const button of buttons)
    await expect(button).toHaveAttribute(
      'aria-pressed',
      initial === 'true' ? 'false' : 'true',
    );
  await userEvent.keyboard(' ');
  for (const button of buttons)
    await expect(button).toHaveAttribute('aria-pressed', initial);
};
