import { icon, story } from './helpers.js';
import { resolveAccent } from '../.storybook/accents.js';
import pitcharyLogo from './assets/pitchary.svg';
import rssLogo from './assets/rss-sidebar.png';

export default { title: 'Components/Sidebar' };

const pitchary = {
  name: 'Pitchary',
  accent: 'pitchary',
  logo: pitcharyLogo,
  language: 'de',
  current: 'pipeline',
  nav: 'Hauptnavigation',
  settings: [
    'finance-settings',
    'gear',
    'Einstellungen',
    ['Allgemein', 'Finanzen', 'Sprache'],
  ],
  toggle: ['Einklappen', 'Ausklappen'],
  items: [
    [
      'dashboard',
      'chart-simple',
      'Dashboard',
      ['Kontakte', 'Offene Angebote', 'Umsatz'],
    ],
    [
      'customers',
      'building',
      'Kunden',
      ['Studio West', 'Nordlicht', 'Atelier 42'],
    ],
    [
      'services',
      'briefcase',
      'Dienstleistungen',
      ['Beratung', 'Entwicklung', 'Workshop'],
    ],
    [
      'pipeline',
      'table-columns',
      'Pipeline',
      [
        'Website für Studio West',
        'Workshop mit Nordlicht',
        'Beratung für Atelier 42',
      ],
      '3',
    ],
    [
      'invoices',
      'file-invoice',
      'Rechnungen',
      ['Entwürfe', 'Versendet', 'Bezahlt'],
    ],
    [
      'finance-customers',
      'chart-column',
      'Auswertung',
      ['Umsatz', 'Ausgaben', 'Ergebnis'],
    ],
    [
      'mcp-activities',
      'list-check',
      'MCP-Aktivitäten',
      ['Kontakte', 'Leistungen', 'Angebote'],
    ],
  ],
};
const rss = {
  name: 'NO-BULLSHIT-RSS',
  accent: 'no-bullshit-rss',
  logo: rssLogo,
  language: 'en',
  current: 'main',
  nav: 'Main views',
  settings: [
    'settings',
    'gear',
    'Settings',
    ['General', 'Sources', 'Language'],
  ],
  toggle: ['Collapse sidebar', 'Expand sidebar'],
  items: [
    [
      'main',
      'rss',
      'Feed',
      [
        'Offline reading with a local archive',
        'How to follow a topic across feeds',
        'A guide to portable subscriptions',
      ],
    ],
    ['digest', 'newspaper', 'Digest', ['Today', 'Yesterday', 'This week']],
    [
      'rankings',
      'ranking-star',
      'Most read',
      ['Browser updates', 'Open source', 'Developer tools'],
    ],
    [
      'watchdog',
      'binoculars',
      'Watchdog',
      ['Local storage', 'Open standards'],
      '2',
    ],
    [
      'analytics',
      'chart-line',
      'Analytics',
      ['Sources', 'Topics', 'Reading history'],
    ],
  ],
};

function example(product, theme, collapsed) {
  function link([route, glyph, label, , count]) {
    const destination = product === pitchary ? `#/${route}` : `#${route}`;
    return `<a class="oj-nav-link" href="${destination}" data-view="${route}" ${route === product.current ? 'aria-current="page"' : ''}>
      ${icon(glyph)}<span data-i18n="${label}">${label}</span>
      ${count ? `<span class="oj-badge oj-badge-accent">${count}</span>` : ''}
    </a>`;
  }
  return story(
    `<div class="oj-story-workspace" lang="${product.language}" data-oj-theme="${theme}" style="--oj-accent:${resolveAccent(product.accent, theme)}">
      <aside class="oj-sidebar" data-oj-sidebar data-oj-collapsed="${collapsed}">
        <div class="oj-sidebar-brand">
          <img src="${product.logo}" width="32" height="32" alt="" />
          <span>${product.name}</span>
        </div>
        <nav class="oj-sidebar-nav" aria-label="${product.nav}">${product.items.map(link).join('')}</nav>
        <div class="oj-sidebar-footer">
          ${link(product.settings)}
          <button type="button" class="oj-nav-link" data-oj-sidebar-toggle>
            ${icon('angles-left')}
            <span class="oj-sidebar-collapse-label">${product.toggle[0]}</span>
            <span class="oj-sidebar-expand-label">${product.toggle[1]}</span>
          </button>
        </div>
      </aside>
      <main class="oj-stack" aria-live="polite">
        <h1 class="oj-heading-2"></h1>
        <ul class="oj-list oj-panel"></ul>
      </main>
    </div>`,
    '',
    (root) => {
      // Only the demo owns navigation. The sidebar leaves URLs and current state alone.
      const views = [...product.items, product.settings];
      const links = root.querySelectorAll('a[data-view]');
      function select(view) {
        const [, , title, rows] = views.find(([route]) => route === view);
        for (const item of links) {
          if (item.dataset.view === view)
            item.setAttribute('aria-current', 'page');
          else item.removeAttribute('aria-current');
        }
        root.querySelector('h1').textContent = title;
        root.querySelector('ul').replaceChildren(
          ...rows.map((row) => {
            const item = document.createElement('li');
            item.className = 'oj-list-item';
            item.textContent = row;
            return item;
          }),
        );
      }
      select(product.current);
      function navigate(event) {
        const target = event.target.closest('a[data-view]');
        if (!target) return;
        event.preventDefault();
        select(target.dataset.view);
      }
      root.addEventListener('click', navigate);
      return () => root.removeEventListener('click', navigate);
    },
  );
}

export const PitcharyExpandedDark = example(pitchary, 'dark', false);
export const PitcharyCollapsedDark = example(pitchary, 'dark', true);
export const PitcharyExpandedLight = example(pitchary, 'light', false);
export const PitcharyCollapsedLight = example(pitchary, 'light', true);
export const RssExpandedDark = {
  name: 'NO-BULLSHIT-RSS Expanded Dark',
  ...example(rss, 'dark', false),
};
export const RssCollapsedDark = {
  name: 'NO-BULLSHIT-RSS Collapsed Dark',
  ...example(rss, 'dark', true),
};
export const RssExpandedLight = {
  name: 'NO-BULLSHIT-RSS Expanded Light',
  ...example(rss, 'light', false),
};
export const RssCollapsedLight = {
  name: 'NO-BULLSHIT-RSS Collapsed Light',
  ...example(rss, 'light', true),
};
