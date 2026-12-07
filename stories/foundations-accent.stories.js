import { PRODUCT_ACCENTS, resolveAccent } from '../.storybook/accents.js';
import { story, icon } from './helpers.js';

export default { title: 'Foundations/Accent' };

const derivedSwatches = [
  '--oj-accent',
  '--oj-accent-hover',
  '--oj-accent-active',
  '--oj-accent-soft',
  '--oj-accent-subtle',
  '--oj-accent-border',
]
  .map(
    (token) =>
      `<div class="oj-story-swatch" style="background: var(${token})"><code>${token}</code></div>`,
  )
  .join('');

const comparisons = PRODUCT_ACCENTS.map(
  ({ value, title }) => `<section class="oj-stack">
    <h3 class="oj-heading-3">${title}</h3>
    <div class="oj-grid" style="--oj-grid-min: 12rem">
      ${['dark', 'light']
        .map(
          (
            theme,
          ) => `<section class="oj-root oj-panel oj-panel-compact oj-stack" data-oj-theme="${theme}" style="--oj-accent: ${resolveAccent(value, theme)}">
            <div class="oj-toolbar"><strong>${theme === 'light' ? 'Light' : 'Dark'}</strong><code class="oj-mono">${resolveAccent(value, theme)}</code></div>
            <button class="oj-button oj-button-primary" type="button">Save</button>
            <nav class="oj-nav" aria-label="${title} ${theme} example">
              <a class="oj-nav-link" href="#${value}-${theme}" aria-current="page">${icon('layer-group')} Overview</a>
            </nav>
            <span class="oj-status oj-status-success"><span class="oj-status-dot" aria-hidden="true"></span>Ready</span>
          </section>`,
        )
        .join('')}
    </div>
  </section>`,
).join('');

export const Derived = story(
  `<div class="oj-stack">
    <section class="oj-panel oj-stack">
      <h2 class="oj-heading-2">Selected product accent</h2>
      <p class="oj-muted">This sample inherits the Accent and Theme toolbar selections.</p>
      <div class="oj-cluster">
        <button class="oj-button oj-button-primary" type="button">Primary action</button>
        <span class="oj-badge oj-badge-accent">Product accent</span>
        <span class="oj-status oj-status-danger"><span class="oj-status-dot" aria-hidden="true"></span>Danger stays independent</span>
      </div>
      <nav class="oj-nav" aria-label="Selected product example">
        <a class="oj-nav-link" href="#selected-product" aria-current="page">${icon('layer-group')} Overview</a>
        <a class="oj-nav-link" href="#selected-product-settings">${icon('gear')} Settings</a>
      </nav>
    </section>
    <div class="oj-grid">${derivedSwatches}</div>
    <h2 class="oj-heading-2">Product presets</h2>
    <div class="oj-grid" style="--oj-grid-min: 28rem">${comparisons}</div>
  </div>`,
  'Choose BulkPixel, Pitchary, NO BULLSHIT RSS or PineFetch in the toolbar. Only --oj-accent changes; derived tokens follow and semantic status colors stay independent. The comparisons show each product in both themes.',
);
