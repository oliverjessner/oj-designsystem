# oliDesignsystem

A calm, compact, CSS-first UI library for desktop tools, browser applications and editorial websites. One family: Comfortaa for UI/content, JetBrains Mono for technical data, independent semantic statuses and one product accent. Framework-independent HTML, CSS and vanilla ESM; no React, Tailwind, router or application state.

## Install

```sh
npm install oli-designsystem
```

## Migrating from oj-designsystem

The package name changes in 1.1.0. Before registry publication, use the local tarball from `npm run build && npm pack` in this repository. In your app, remove `oj-designsystem` and install the tarball with `npm install /path/to/oli-designsystem-1.1.0.tgz`. After publication, use `npm install oli-designsystem@^1.1.0`. Commit the updated app lockfile.

- Replace `oj-designsystem` with `oli-designsystem` in ESM and CSS imports, bundler aliases and package lookups.
- Update asset copies and verification scripts from `node_modules/oj-designsystem/dist/` to `node_modules/oli-designsystem/dist/`, including fonts and icons. Existing public vendor URLs can stay the same if the copy destination stays the same.
- Update repository links and source downloads to [oliverjessner/oliDesignsystem](https://github.com/oliverjessner/oliDesignsystem). Keep existing `oj-*` classes, `--oj-*` tokens, `data-oj-*` attributes, `oj:*` events and JavaScript calls.

## Quick start

```js
import 'oli-designsystem/styles.css';
import { initOJ, toast } from 'oli-designsystem';

const cleanup = initOJ(); // after markup is mounted
// toast('Export completed', { type: 'success' });
// cleanup(); before removing the UI owned by this call
```

```html
<body class="oj-app">
  <section class="oj-panel oj-stack">
    <header class="oj-section-header">
      <h1 class="oj-heading-2">Investigation</h1>
      <button class="oj-button oj-button-primary">
        <i class="fa-solid fa-plus" aria-hidden="true"></i> New item
      </button>
    </header>
    <div class="oj-field">
      <label class="oj-label" for="search">Search</label>
      <input id="search" class="oj-input" type="search" />
    </div>
  </section>
</body>
```

`oj-app`, `oj-site` or `oj-root` opts into base typography, foreground/background and minimal reset. Components can also be used individually. No global body height/overflow/user-selection restrictions are imposed. CSS-only components do not need initialization. Bundlers support the JS CSS import above or `@import 'oli-designsystem/styles.css'` in their CSS entry; plain static websites use a copied stylesheet URL.

## Accent and themes

After importing the stylesheet:

```css
:root {
  --oj-accent: #22c55e;
}
```

Storybook provides product presets for BulkPixel (`#22C55E`), Pitchary (`#4D8DFF`), NO BULLSHIT RSS (`#FEDD3E`) and PineFetch (`#5AF4D4` in Dark, `#007D68` in Light). The Accent toolbar updates `--oj-accent` on every story container; derived states and a luminance-based contrasting foreground follow automatically in current browsers. Semantic danger/success/warning/info remain independent. CSS defaults to dark; explicit scopes use `data-oj-theme="light"` or `data-oj-theme="dark"`. Call `initTheme()` for synchronized sun/moon toggles and a saved or system preference. The optional blocking `theme-init.js` restores the choice before first paint. See [THEMING](docs/THEMING.md) for public/derived tokens, nesting and support.

## Typography and icons

Local unicode-subsetted variable WOFF2 fonts ship in `dist/assets/fonts/`, with `font-display: swap`: Comfortaa 400/500/600/700; JetBrains Mono 400/500/600 plus italic. No font network dependency. Comfortable UI sizes are 12/13px labels, 14px body and 16px reading text. Inspect the typography matrix in Storybook at desktop/mobile sizes.

Official `@fortawesome/fontawesome-free` core/solid/regular/brands CSS and WOFF2 files are included in `styles.css`; `fontawesome.css` is also exported separately. Icons retain the official `fa-*` classes. Icon-only actions need an accessible name:

```html
<button class="oj-icon-button" aria-label="Settings">
  <i class="fa-solid fa-gear" aria-hidden="true"></i>
</button>
```

Fonts/icons retain their own licenses: [THIRD-PARTY-NOTICES](THIRD-PARTY-NOTICES.md), with complete original notices in `dist/licenses/`.

## Components

Foundations: tokens, typography, links, divider, focus, motion, screenreader utility, subtle opt-in scrollbars and small layout primitives.

Controls/content: button variants, icon buttons, every native input type, textarea/select, checkbox/radio/switch/range, radio segmented choices, panels, configurable AboutPanels, app headers with responsive overflow navigation, navigation/breadcrumb/pagination, tables/lists, badges/tags/status, metrics, alerts/messages, progress/spinner/skeleton, empty state, dropzone presentation, path/code and native details. Editorial: opt-in prose, article/project cards, metadata/byline, callout/blockquote, site header/footer.

[COMPONENTS](docs/COMPONENTS.md) documents purpose, markup, variants, states and accessibility. [INVENTORY](docs/INVENTORY.md) records which patterns are shared and which decisions belong to each app.

## JavaScript components

```js
import {
  initSidebars,
  setSidebarCollapsed,
  initTabs,
  initDropdowns,
  createMultiselect,
  initTooltips,
  initDialogs,
  initCountUps,
  initVideoPreviews,
  openDialog,
  closeDialog,
  confirmDialog,
  toast,
} from 'oli-designsystem';
```

Explicit scoped initialization is idempotent and returns cleanup. Tabs provide roving focus/arrows/Home/End; menus provide keyboard/outside/Escape dismissal; tooltips describe existing accessible triggers; native modal dialogs preserve focus; toasts stack, announce safely and pause dismissal on hover/focus. User strings are rendered with `textContent`. Public events use `oj:*`. [JS-API](docs/JS-API.md) describes all behavior/events and ownership.

`createMultiselect({ label, options, value })` creates a searchable checkbox multiselect with a selection summary, reset action and responsive panel. Mount its returned `node`, use `value()` / `setValue()` / `setOptions()`, listen for `oj:change`, and call `dispose()` before removal. It owns its lifecycle independently of `initOJ`. See the [Multiselect API](docs/JS-API.md#multiselect) and **Components/Multiselect** stories.

## Desktop navigation

Wrap an existing `.oj-sidebar-nav` in `<aside class="oj-sidebar" data-oj-sidebar>`. Use a native button with `data-oj-sidebar-toggle` in the footer. Call `initOJ()` once after mounting. The [full example](docs/COMPONENTS.md#collapsible-sidebar) includes branding, counters and optional persistence. [Programmatic control](docs/JS-API.md#sidebars) works with the same markup. Explore Pitchary and NO-BULLSHIT-RSS in **Components/Sidebar** in Storybook.

## Website usage

Website components include [Section Intro, Hero / Display Headline, Split / CTA Section, Video Card and Steps](docs/COMPONENTS.md#section-intro). These CSS-first compositions use existing buttons, cards and typography tokens. Video Cards keep native controls and optionally use `initVideoPreviews` (included in `initOJ`) for muted viewport playback with a pause button and reduced-motion support. Examples and variants live under **Website** in Storybook.

```html
<header class="oj-site-header">…</header>
<main class="oj-container">
  <article class="oj-prose">
    <h1>Article title</h1>
    <p>Article content…</p>
  </article>
</main>
<footer class="oj-site-footer">…</footer>
```

Prose is opt-in and uses a readable 68ch measure. Big Numbers sections use `oj-big-number-section`, `oj-big-number-list` and native term/value pairs for prominent website statistics. Optional `data-oj-count-up` values animate once when visible through `initOJ` or `initCountUps`; final HTML remains readable without JavaScript and with reduced motion. See the complete [markup example](docs/COMPONENTS.md#big-numbers-website-section) and [animation API](docs/JS-API.md#count-up-animation).

Use `createAppSettings({ appName, logo })` for System, Light and Dark previews, an English / Deutsch switch and a localized About dialog. Append `node` in your theme scope and listen for `oj:languagechange` to translate the rest of the app. See the [settings example](docs/JS-API.md#app-settings).

Use `createAboutPanel({ appName, version, onOpenExternal })` for app information with optional logo, description, author, license, website and source code. It uses literal text and host-owned callbacks. See the [API](docs/JS-API.md#about-panels) and [Tauri About-window integration](docs/TAURI-ABOUT.md).

Use `createAboutModal({ appName, version, accent, onOpenExternal })` for the complete shared About dialog. Mount `node`, call `open(trigger)`, and `dispose()` before removal. It owns the single frame, borderless content, fixed Website / Source code / Close buttons, Light/Dark appearance, Escape and focus return. See the [modal API](docs/JS-API.md#about-modals).

The consumer chooses page structure, branding, routes and navigation content. For static sites, copy the complete `dist/` directory, keeping `assets/` and `licenses/` alongside the stylesheets. Tauri/Electron need only their normal local bundler/assets, with no native-library assumptions in this package.

## Storybook and development

Node 22.12+ and npm. A lockfile pins the dependency graph.

```sh
npm ci
npx playwright install chromium firefox webkit
npm run dev    # live Storybook on port 6006
npm run check  # same checks as CI
```

Development serves `src/js` and `src/css` directly with local fonts and icons. The static Storybook build uses `dist/`. Run `npm run build-storybook` before running `npm run test:browser` on its own. Failed browser tests retain screenshots and traces in `test-results/`.

Storybook includes Introduction, foundation/type/token/icon stories, component states, website patterns, toolbar/settings/form/table patterns and complete DesktopTool/EditorialWebsite examples. Accent and viewport toolbars support visual review; the accessibility addon surfaces violations. Production package contains only distribution, docs and license/readme/changelog files.

[The examples](https://github.com/oliverjessner/oliDesignsystem/tree/main/examples) use the public package imports and built output. Run `npm run build` in this repository first, then `npm install && npm run dev` in an example. `npm run verify:package` checks exports, assets and notices. `npm run verify:consumer` installs the tarball outside this repository, builds the vanilla, website and Tauri examples and checks the About, AppSettings and Sidebar types.

## Accessibility

Native semantic elements, visible `:focus-visible`, labels/error associations, keyboard patterns, live regions and reduced motion aim at WCAG 2.2 AA. Public behavior and real-browser accessibility/contrast checks cover representative components, both themes and product accents. These checks do not certify consumer pages; consumers remain responsible for content, labels, meaningful status text, appropriate interaction semantics and their custom theme contrast. Use text with status dots; never encode status only through color. Compact controls expand for coarse pointers.

## AI agents and versioning

[AI-AGENTS](docs/AI-AGENTS.md) is the short integration guide and cheat sheet. [ARCHITECTURE](docs/ARCHITECTURE.md) describes module boundaries and design principles.

PATCH fixes bugs/visual details without breaking API; MINOR adds components/APIs; MAJOR breaks documented contracts. The 1.0 public markup and API establish the compatibility baseline. [CHANGELOG](docs/CHANGELOG.md) starts at 0.1.0. MIT for original code; third-party assets retain their included licenses.
