# 1.1.0

- Rename the project to **oliDesignsystem**, the npm package to `oli-designsystem` and the GitHub repository to [oliverjessner/oliDesignsystem](https://github.com/oliverjessner/oliDesignsystem). Follow the [migration guide](../README.md#migrating-from-oj-designsystem) for imports and `node_modules` paths. Existing `oj-*`, `--oj-*`, `data-oj-*`, `oj:*` and JavaScript contracts remain compatible.
- Add a [collapsible desktop sidebar](COMPONENTS.md#collapsible-sidebar) with app branding, centered scrollable navigation, optional footer actions, badges, counters, icon-only tooltips and configurable widths. It follows theme, accent, keyboard focus and reduced motion preferences.
- Add [`initSidebars` and `setSidebarCollapsed`](JS-API.md#sidebars), `initOJ` integration, optional localStorage persistence, the `oj:sidebarchange` event and TypeScript declarations. Consumers keep routing, link attributes and translations.
- Update Storybook branding, titles and eight interactive Pitchary and NO-BULLSHIT-RSS sidebar examples across both themes and states. Update documentation, example imports, CI, build banners, package checks and release safeguards for the new package. Extend unit, browser, accessibility and packed consumer coverage without new runtime dependencies.
- Accept both the npm 12 keyed object and earlier array output from `npm pack --json` in package and consumer verification.
- Align the three examples with the repository's Vite 8.4.1 development dependency to address [GHSA-p4f5-76q4-ffq7](https://github.com/advisories/GHSA-p4f5-76q4-ffq7).

# 1.0.3

- Add `createAppSettings({ appName, logo })` with BulkPixel’s System, Light and Dark previews, saved English and German preferences, and a localized About dialog with optional version.

# 1.0.2

- Add `createAboutModal` with a single outer frame, borderless metadata, fixed shared actions, local accent, native Escape/focus return and responsive Light/Dark stories and tests for Pitchary, BulkPixel and NO BULLSHIT RSS.

# 1.0.0

- Keep long dropdowns scrollable to the final item without position-induced scroll resets, while preserving CSS height limits.

- Add a shared responsive app header with status badges and accessible overflow navigation.
- Add a complete light theme and synchronized, persistent theme toggles with prepaint restoration.
- Centralize the four product accent presets, including the PineFetch light-theme variant.
- Add a configurable AboutPanel with host-owned external actions and a separate Tauri window example.

# 0.3.0

- Prevent accidental text selection on action controls, checkbox/radio and switch labels, tabs, segmented choices, menus, navigation links, interactive tags/list items and accordion/sort triggers. Keep information and readonly form values copyable; document and test the scoped selection policy.
- Preserve multiselect scroll offsets while positioning long panels, keeping the final choices and reset button reachable in Safari and other browsers. Keyboard navigation scrolls focused choices into view; clicking the trigger closes the panel reliably inside Safari scroll containers.
- Add `createMultiselect` with searchable native checkbox choices, selection summaries, reset, keyboard navigation and viewport-aware panels. Includes option/value setters, localized plain-text labels, typed `oj:change` events, Storybook examples and public behavior/browser coverage. Extracted from Pitchary's tag filter without product texts, badges, filtering rules or dependencies.

# 0.2.0

- Add Section Intro, Hero / Display Headline, Split / CTA Section, Video Card and Steps website components with responsive compositions and local Storybook media. Optional `initVideoPreviews` provides muted viewport previews with native playback fallback, a keyboard pause/play control, reduced-motion handling and reversible cleanup; `initOJ` includes it.
- Add a responsive Big Numbers website section and scoped `initCountUps` animation with viewport triggering, locale/decimal/unit formatting, stable accessible values, reduced-motion fallback and reversible cleanup. `initOJ` discovers `data-oj-count-up` automatically.
- Add `oj-bullet-list` for native text lists with visible points, wrapped content and nested circle markers, including Storybook examples and API documentation.

# 0.1.0

- Initial original CSS-first design system for browser, desktop and static website consumers.
- Dark tokens, single accent API, local Comfortaa / JetBrains Mono, Font Awesome Free.
- Native controls, data/navigation/feedback components and opt-in editorial prose.
- Scoped, idempotent ESM tabs, menus, tooltips, dialog helpers and accessible toasts.
- HTML Storybook, source analysis, migration/agent guides and packed-package consumer checks.
