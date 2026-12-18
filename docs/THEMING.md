# Themes and tokens

Use `data-oj-theme="light"` or `data-oj-theme="dark"` on the application root or an independent subtree. Both themes use the same component markup. Backgrounds, surfaces, text, borders, form fields, status colors and interaction states come from semantic tokens; product branding remains `--oj-accent`.

CSS keeps the existing dark default when no theme is selected. `initTheme()` chooses a saved preference, otherwise the system preference, and keeps every theme toggle in its scope synchronized. Use the small classic bootstrap before the stylesheet to resolve the initial theme before the page can paint.

## Minimal integration

Copy the package's `dist` directory to your app's static `/vendor/oli-designsystem` directory, including its local assets. This complete example needs no runtime CDN or framework:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>My app</title>
    <script src="/vendor/oli-designsystem/theme-init.js"></script>
    <link rel="stylesheet" href="/vendor/oli-designsystem/styles.css" />
    <style>
      :root {
        --oj-accent: #22c55e;
      }
    </style>
  </head>
  <body class="oj-app">
    <button
      class="oj-icon-button oj-theme-toggle"
      type="button"
      data-oj-theme-toggle
      aria-label="Dark theme"
      aria-pressed="false"
    >
      <i
        class="fa-solid fa-sun"
        data-oj-theme-icon="light"
        aria-hidden="true"
      ></i>
      <i
        class="fa-solid fa-moon"
        data-oj-theme-icon="dark"
        aria-hidden="true"
      ></i>
    </button>
    <main class="oj-container"><h1 class="oj-heading-1">My app</h1></main>
    <script type="module">
      import { initOJ, initTheme } from '/vendor/oli-designsystem/index.js';
      const cleanupTheme = initTheme();
      const cleanupUI = initOJ();
      // Call cleanupUI() and cleanupTheme() before disposing an owned app scope.
    </script>
  </body>
</html>
```

In a bundled app, keep the same early classic script and import `initOJ` / `initTheme` from `oli-designsystem` in your entry module. The package also exports the classic file as `oli-designsystem/theme-init.js` for your build to copy. Its only effect is applying the initial root theme; it exposes no global object and does not initialize controls. Importing the main ESM entry remains side-effect-free. Keep the bootstrap before stylesheet/body markup and avoid `async`, `defer` or `type="module"` on that script.

The shared [AppHeader](COMPONENTS.md#app-header) places this same button in its final utility slot:

```html
<div class="oj-app-header-actions">
  <button
    class="oj-icon-button oj-theme-toggle"
    type="button"
    data-oj-theme-toggle
    aria-label="Dark theme"
    aria-pressed="false"
  >
    <i
      class="fa-solid fa-sun"
      data-oj-theme-icon="light"
      aria-hidden="true"
    ></i>
    <i
      class="fa-solid fa-moon"
      data-oj-theme-icon="dark"
      aria-hidden="true"
    ></i>
  </button>
</div>
```

Keep the accessible name stable: `aria-pressed="true"` means the dark theme is active. The current theme's sun or moon is shown; the decorative icons stay hidden from assistive technology. Native Enter/Space activation and the shared visible focus ring work without extra keyboard handlers. You can place several buttons in one scope; the controller updates them together.

## Preference, storage and lifecycle

```js
import { applyTheme, initTheme } from 'oli-designsystem';

// Optional synchronous step when your app supplies its own blocking head script:
applyTheme(document, { storageKey: 'my-app-theme', defaultTheme: 'system' });

// After markup is available:
const cleanup = initTheme(document, {
  storageKey: 'my-app-theme',
  defaultTheme: 'system',
});
```

`storageKey` defaults to `oj-theme`; set it to `null` to disable preference storage for isolated previews. `defaultTheme` accepts `system` (default), `light` or `dark`. A saved `light`, `dark` or `system` choice takes priority. Invalid values are ignored. System follows live `prefers-color-scheme` changes. [App settings](JS-API.md#app-settings) lets users return to System after a fixed choice. It clears the key for a system default and saves `system` for a fixed default. Controllers using the same non-null storage key share one preference in the current page and across windows; removing the saved key returns to the configured default. Use `null` or a different key for an independent controller. If browser storage is unavailable, the toggle still works for the current page.

When using a custom key or default with the classic bootstrap, configure its script to match the controller:

```html
<script
  src="/vendor/oli-designsystem/theme-init.js"
  data-oj-theme-storage-key="my-app-theme"
  data-oj-theme-default="system"
></script>
```

Theme initialization is separate from `initOJ`, so applications opt into persistence and system-preference behavior explicitly. It is scoped and idempotent: keep the original cleanup handle, since a later no-op initialization cannot dispose the existing owner. Cleanup releases listeners and restores owned button attributes while leaving the chosen root scheme in place. `applyTheme()` applies and returns the resolved `light` / `dark` value synchronously; it does not register a new controller or write storage. An existing controller synchronizes its buttons to the resolved scheme. See the [JavaScript API](JS-API.md#themes) for events.

## Product accent and nested scopes

Load the library first, then set the app accent:

```css
:root {
  --oj-accent: #22c55e;
}
```

The theme controller changes `data-oj-theme` and keeps consumer-supplied accent properties intact. Hover/active backgrounds, soft/subtle fills, borders, readable accent text and primary-button foreground derive from the current `--oj-accent`. Relative-color luminance chooses a dark or light primary foreground. Semantic success/warning/danger/info remain independent of branding, with readable colors for each theme.

### Storybook product presets

The Accent toolbar uses the shared presets in `.storybook/accents.js`. Selecting a product sets `--oj-accent` on the story container, so every story uses the existing derived color tokens. Changing the Theme toolbar or a canvas theme toggle also resolves the selected product's matching theme variant.

| Product         | Dark      | Light     |
| --------------- | --------- | --------- |
| BulkPixel       | `#22C55E` | `#22C55E` |
| Pitchary        | `#4D8DFF` | `#4D8DFF` |
| NO BULLSHIT RSS | `#FEDD3E` | `#FEDD3E` |
| PineFetch       | `#5AF4D4` | `#007D68` |

Applications can use the same theme-specific branding through CSS. For PineFetch, load this after the library stylesheet:

```css
:root {
  --oj-accent: #5af4d4;
}
:root[data-oj-theme='light'] {
  --oj-accent: #007d68;
}
```

`initTheme()` continues to manage the scheme and preference; these selectors choose the corresponding accent when the root theme changes. The generic controller does not need app names or product presets.

A theme scope recomputes dependent properties with its own accent:

```html
<section class="oj-root" data-oj-theme="light" style="--oj-accent: #4d8dff">
  <button class="oj-button oj-button-primary">Save</button>
</section>
```

Explicit nested `[data-oj-theme]` scopes are independent boundaries. Parent toggles change the parent scheme; they leave the authored nested scheme intact. Call `initTheme(nestedElement, { storageKey: null, defaultTheme: 'light' })` if a nested scope needs its own toggles. Use a distinct storage key when independent scopes need separate saved preferences. `.oj-theme` can recompute derived accents while inheriting the surrounding scheme. Setting an accent on an arbitrary descendant without such a scope does not recompute inherited derived properties.

Native dialogs inherit their DOM theme; toasts accept a root in that same scope. Storybook has Light/Dark and Accent toolbars, explicit **Foundations/Theme** examples, two synchronized toggle buttons and functional toggles in every **Patterns/AppHeader** story. Storybook controllers disable persistence so previews do not overwrite saved app choices.

## Public customization API

Override input/base tokens at the theme root and check contrast after changing them.

| Group                                        | Tokens                                                                                                           |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Branding                                     | `--oj-accent`                                                                                                    |
| Fonts                                        | `--oj-font-sans`, `--oj-font-mono`                                                                               |
| Canvas                                       | `--oj-bg`, `--oj-bg-elevated`                                                                                    |
| Surfaces                                     | `--oj-surface`, `--oj-surface-hover`, `--oj-surface-active`                                                      |
| Borders                                      | `--oj-border-subtle`, `--oj-border`, `--oj-border-strong`, `--oj-border-control`                                 |
| Text                                         | `--oj-text`, `--oj-text-muted`, `--oj-text-soft`, `--oj-text-disabled`                                           |
| Semantics                                    | `--oj-success`, `--oj-warning`, `--oj-danger`, `--oj-info`                                                       |
| Native controls and overlay                  | `--oj-color-scheme`, `--oj-overlay`                                                                              |
| Type scale                                   | `--oj-text-xs`, `--oj-text-sm`, `--oj-text-md`, `--oj-text-lg`, `--oj-text-xl`, `--oj-text-2xl`, `--oj-text-3xl` |
| Leading                                      | `--oj-leading-tight`, `--oj-leading-normal`, `--oj-leading-relaxed`                                              |
| Weights                                      | `--oj-weight-normal`, `--oj-weight-medium`, `--oj-weight-semibold`, `--oj-weight-bold`                           |
| Spacing                                      | `--oj-space-1` through `--oj-space-6`, then `--oj-space-8`, `--oj-space-10`, `--oj-space-12`                     |
| Radius                                       | `--oj-radius-sm`, `--oj-radius-md`, `--oj-radius-lg`, `--oj-radius-full`                                         |
| Shadow                                       | `--oj-shadow-sm`, `--oj-shadow-md`, `--oj-shadow-lg`, `--oj-shadow-dialog`                                       |
| Motion                                       | `--oj-duration-fast`, `--oj-duration-normal`, `--oj-duration-slow`, `--oj-ease`                                  |
| Layers                                       | `--oj-z-dropdown`, `--oj-z-sticky`, `--oj-z-overlay`, `--oj-z-dialog`, `--oj-z-tooltip`, `--oj-z-toast`          |
| Density                                      | `--oj-control-height`, `--oj-control-height-compact`; coarse-pointer targets use larger defaults                 |
| Width                                        | `--oj-content-width`, `--oj-prose-width`                                                                         |
| [Sidebar](COMPONENTS.md#collapsible-sidebar) | `--oj-sidebar-width` (13.75rem), `--oj-sidebar-collapsed-width` (3.5rem)                                         |
| Focus                                        | `--oj-focus-color`, `--oj-focus-width`, `--oj-focus-offset`                                                      |
| Layout inputs                                | `--oj-gap`, `--oj-grid-min`                                                                                      |

Source defaults live in `src/css/tokens.css`. The standalone `oli-designsystem/tokens.css` export provides the vocabulary without component CSS. `fonts.css` and `fontawesome.css` are separately exported; `styles.css` includes all foundations and components.

## Derived tokens

Use these for custom domain components; normally do not override them individually:

- Accent: `--oj-accent-hover`, `--oj-accent-active`, `--oj-accent-soft`, `--oj-accent-subtle`, `--oj-accent-border`, `--oj-accent-text`, `--oj-accent-foreground`, `--oj-accent-hover-foreground`, `--oj-accent-active-foreground` and `--oj-accent-indicator` for non-text control indicators.
- Status surfaces: `--oj-success-soft`, `--oj-warning-soft`, `--oj-danger-soft`, `--oj-info-soft`.
- Fields: `--oj-field-bg`, `--oj-field-text`, `--oj-field-border`, `--oj-field-placeholder`, `--oj-field-hover-border`, `--oj-field-readonly-bg`, `--oj-field-readonly-text`, `--oj-field-disabled-bg`, `--oj-field-disabled-text`.
- Text selection: `--oj-selection-bg`, `--oj-selection-text`.

Component-local properties remain implementation details unless the component docs list them as customization inputs. Overriding derived values separately can break single-accent behavior or reduce contrast. Font Awesome's official `--fa-*` tokens belong to the upstream icon API.

## Density, focus and motion

Controls use compact desktop sizing and larger coarse-pointer targets. Prose has a relaxed reading context. Focus uses a readable ring independent of arbitrary accent colors. Reduced-motion media overrides functional animation and transitions. Layers express menu/sticky/overlay/dialog/toast ordering; native dialog additionally uses the browser's top layer.

Run `npm run test:browser` for theme changes, startup preference restoration, contrast and keyboard behavior. Check both themes in Storybook, including status colors, form states, long text and custom accent combinations.
