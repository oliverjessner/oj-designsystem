import { story, icon } from './helpers.js';
import bulkpixelLogo from './assets/bulkpixel.png';
import pinefetchLogo from './assets/pinefetch.png';
import rssLogo from './assets/no-bullshit-rss.png';

export default { title: 'Patterns/AppHeader' };

// Repository-authored examples; application data belongs in textContent.
const header = ({ name, logo, items, actions = '' }) => `
  <header class="oj-app-header" data-oj-app-header>
    <a class="oj-app-header-brand" href="#workspace">
      <img class="oj-app-header-logo" src="${logo}" width="32" height="32" alt="" />
      <span class="oj-app-header-name">${name}</span>
    </a>
    <nav class="oj-app-header-nav" aria-label="${name} navigation">
      <div class="oj-nav" data-oj-app-header-links>
        ${items
          .map(
            ({ label, glyph, current, status }) => `
          <a class="oj-nav-link" href="#${label.toLowerCase().replaceAll(' ', '-')}"${current ? ' aria-current="page"' : ''}>
            ${icon(glyph)}<span>${label}</span>${status ? `<span class="oj-badge oj-badge-success">${status}</span>` : ''}
          </a>`,
          )
          .join('')}
      </div>
      <div class="oj-dropdown oj-app-header-more" data-oj-dropdown hidden>
        <button class="oj-button oj-button-ghost" type="button" data-oj-dropdown-trigger>
          More ${icon('chevron-down')}
        </button>
        <div class="oj-menu" data-oj-dropdown-menu aria-label="More navigation" hidden></div>
      </div>
    </nav>
    <div class="oj-app-header-actions">
      ${actions}
      <button class="oj-icon-button oj-theme-toggle" type="button"
              data-oj-theme-toggle aria-label="Dark theme" aria-pressed="false">
        <i class="fa-solid fa-sun" data-oj-theme-icon="light" aria-hidden="true"></i>
        <i class="fa-solid fa-moon" data-oj-theme-icon="dark" aria-hidden="true"></i>
      </button>
    </div>
  </header>`;

export const Utility = story(
  header({
    name: 'Image workspace',
    logo: bulkpixelLogo,
    items: [{ label: 'Settings', glyph: 'gear' }],
    actions:
      '<span class="oj-status oj-status-success"><span class="oj-status-dot" aria-hidden="true"></span>Ready</span>',
  }),
  'A flat utility header combines local branding, a named settings destination, status and a shared theme toggle.',
);

export const Navigation = story(
  header({
    name: 'PineFetch',
    logo: pinefetchLogo,
    items: [
      { label: 'Download', glyph: 'download', current: true },
      { label: 'History', glyph: 'clock-rotate-left' },
      { label: 'Library', glyph: 'photo-film' },
      { label: 'Settings', glyph: 'gear' },
    ],
  }),
  'PineFetch: four destinations with icon and text. The accent comes from the current product scope.',
);

export const WithStatus = story(
  header({
    name: 'BulkPixel',
    logo: bulkpixelLogo,
    items: [
      { label: 'Convert', glyph: 'images' },
      {
        label: 'Watched Folders',
        glyph: 'folder-open',
        current: true,
        status: '5 active',
      },
      { label: 'History', glyph: 'clock-rotate-left' },
      { label: 'Settings', glyph: 'gear' },
    ],
  }),
  'BulkPixel: the status badge stays with Watched Folders, including when that destination moves into More.',
);

export const ManyItems = story(
  header({
    name: 'NO BULLSHIT RSS',
    logo: rssLogo,
    items: [
      { label: 'Articles', glyph: 'newspaper', current: true },
      { label: 'Feeds', glyph: 'rss' },
      { label: 'Rules', glyph: 'filter' },
      { label: 'Digests', glyph: 'layer-group' },
      { label: 'Statistics', glyph: 'chart-simple' },
      { label: 'Settings', glyph: 'gear' },
    ],
  }),
  'Six RSS destinations keep their order as the available width changes. Open More with Enter, Space or ArrowDown; use arrows, Home/End and Escape.',
);
