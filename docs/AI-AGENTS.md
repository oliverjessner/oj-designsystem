# Using oliDesignsystem in an app

## Copy into the app's AGENTS.md

> Check the installed version with `npm ls oli-designsystem` in the app. Use the documentation shipped with that version, starting at `node_modules/oli-designsystem/docs/AI-AGENTS.md`. Import only public package exports.

## Install, styles, JavaScript

```sh
npm install oli-designsystem
```

```js
import 'oli-designsystem/styles.css';
import { initOJ, initTheme, toast } from 'oli-designsystem';

// Call after mounting the app's markup. Run the returned function before removal.
function enhanceApp(root) {
  const cleanupTheme = initTheme(root);
  const cleanupOJ = initOJ(root);
  return () => {
    cleanupOJ();
    cleanupTheme();
  };
}
```

**Call `initTheme` separately** on the document or element that owns the theme. `initOJ` only enhances mounted components. For new markup, call `initOJ` on the new subtree and keep each returned cleanup function. Only the call that first initialized a component can clean it up.

The repository's [`examples/vanilla`](https://github.com/oliverjessner/oliDesignsystem/tree/main/examples/vanilla) combines a header with overflow navigation, theme toggle, About dialog and view cleanup.

Use `oj-app`, `oj-site` or `oj-root` on the UI root to opt into base typography/background. Set branding **after** the stylesheet:

```css
:root {
  --oj-accent: #22c55e;
}
/* For a nested product scope use [data-oj-theme="dark"] and set its --oj-accent. */
```

## Interactive components

Use `initOJ(root)` for the rows marked **Yes**, or call the individual initializer for a single behavior. Call the returned cleanup function before removing the markup.

| Purpose                                                  | Public API          | In `initOJ` | Mount                                               | Cleanup                |
| -------------------------------------------------------- | ------------------- | ----------- | --------------------------------------------------- | ---------------------- |
| [Header overflow](COMPONENTS.md#app-header)              | `initAppHeaders`    | Yes         | `data-oj-app-header` with links and empty More menu | Returned cleanup       |
| [Collapsible sidebar](COMPONENTS.md#collapsible-sidebar) | `initSidebars`      | Yes         | `data-oj-sidebar` with `.oj-sidebar-nav` and toggle | Returned cleanup       |
| [Switch panels](JS-API.md#tabs)                          | `initTabs`          | Yes         | `data-oj-tabs` with tablist and panels              | Returned cleanup       |
| [Action menu](COMPONENTS.md#dropdown-and-menu)           | `initDropdowns`     | Yes         | `data-oj-dropdown` with trigger and menu            | Returned cleanup       |
| [Tooltip](JS-API.md#tooltip)                             | `initTooltips`      | Yes         | `data-oj-tooltip` on trigger                        | Returned cleanup       |
| [Native dialog](JS-API.md#native-dialogs)                | `initDialogs`       | Yes         | `dialog[data-oj-dialog]` and opener in scope        | Returned cleanup       |
| [Animate a number](JS-API.md#count-up-animation)         | `initCountUps`      | Yes         | `data-oj-count-up` on final text                    | Returned cleanup       |
| [Video preview](JS-API.md#video-previews)                | `initVideoPreviews` | Yes         | `data-oj-video-preview` with video and toggle       | Returned cleanup       |
| [Theme toggle](JS-API.md#themes)                         | `initTheme`         | No          | `button[data-oj-theme-toggle]` in theme scope       | Theme cleanup          |
| [Searchable selection](JS-API.md#multiselect)            | `createMultiselect` | No          | Append `node` before opening                        | Dispose and remove     |
| [App settings](JS-API.md#app-settings)                   | `createAppSettings` | No          | Append `node` in the theme scope                    | Dispose and remove     |
| [Embedded app info](JS-API.md#about-panels)              | `createAboutPanel`  | No          | Append `node` to container                          | Dispose and remove     |
| [About dialog](JS-API.md#about-modals)                   | `createAboutModal`  | No          | Append `node` in theme scope, then `open(trigger)`  | Dispose and remove     |
| [Confirmation](JS-API.md#native-dialogs)                 | `confirmDialog`     | No          | Automatic                                           | Automatic on close     |
| [Notification](JS-API.md#toast)                          | `toast`             | No          | Automatic in `root`                                 | Timeout or `dismiss()` |

**Multiselect, AppSettings, AboutPanel and AboutModal each own their lifecycle.** Keep the factory handle, remove app listeners, call `handle.dispose()`, then `handle.node.remove()`. For either About factory, supply `onOpenExternal` whenever you provide `website` or `sourceCode`.

For a settings page use `createAppSettings({ appName, logo })`. It reuses the app's `initTheme` controller or starts one on the supplied root. Read `language()` on mount and handle `oj:languagechange` to translate the rest of the app. Supply `onAbout(trigger)` if the app already owns its About window.

## Component examples

```html
<button class="oj-button oj-button-primary">Save</button>
<div class="oj-field">
  <label class="oj-label" for="name">Name</label>
  <input class="oj-input" id="name" aria-describedby="name-help" />
  <p class="oj-helper" id="name-help">Choose a descriptive name.</p>
</div>
<section class="oj-panel"><h2 class="oj-heading-2">Settings</h2></section>
<span class="oj-badge oj-badge-success">Ready</span>
```

```html
<div class="oj-tabs" data-oj-tabs>
  <div class="oj-tab-list" role="tablist" aria-label="Project">
    <button
      class="oj-tab"
      role="tab"
      aria-selected="true"
      id="overview-tab"
      aria-controls="overview"
    >
      Overview
    </button>
    <button class="oj-tab" role="tab" id="history-tab" aria-controls="history">
      History
    </button>
  </div>
  <div
    class="oj-tab-panel"
    role="tabpanel"
    id="overview"
    aria-labelledby="overview-tab"
  >
    Overview content
  </div>
  <div
    class="oj-tab-panel"
    role="tabpanel"
    id="history"
    aria-labelledby="history-tab"
  >
    History content
  </div>
</div>
<table class="oj-table">
  <caption>
    Projects
  </caption>
  <thead>
    <tr>
      <th scope="col">Name</th>
      <th scope="col">Status</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Research</td>
      <td>Ready</td>
    </tr>
  </tbody>
</table>
<button class="oj-button oj-button-secondary" data-oj-dialog-open="settings">
  Settings
</button>
<dialog
  class="oj-dialog"
  data-oj-dialog
  id="settings"
  aria-labelledby="settings-title"
>
  <div class="oj-dialog-body">
    <h2 id="settings-title">Settings</h2>
    <button class="oj-button oj-button-secondary" data-oj-dialog-close>
      Close
    </button>
  </div>
</dialog>
```

```js
toast('Export completed', { type: 'success' }); // plain text, duration: 0 to persist
```

## Choosing components

- Check [component markup](COMPONENTS.md), the [JavaScript API](JS-API.md) and Storybook before adding custom controls. Keep routing, business logic and app layout in the app.
- Use the documented `data-oj-*` attributes and listen for `oj:*` events. Read their payload from `event.detail`.
- Use [tokens](THEMING.md) and `--oj-accent` for branding. Preserve independent status colors and avoid overriding component selectors.
- Use bundled Comfortaa for UI, JetBrains Mono for technical data and Font Awesome for icons. Give `oj-icon-button` an `aria-label` and its decorative icon `aria-hidden="true"`.
- Preserve labels, keyboard behavior, focus and accessibility states. Keep information and readonly fields [copyable](COMPONENTS.md#text-selection-policy).

```text
Need a button?     → oj-button
Need an input?     → oj-input
Need a panel?      → oj-panel
Need status?       → oj-status
Need a table?      → oj-table
Need big numbers? → oj-big-number-section + oj-big-number-list
Need a website intro? → oj-section-intro + oj-section-title + oj-lead
Need a hero?      → oj-hero + oj-display
Need a split CTA? → oj-split-section
Need video?       → oj-card oj-video-card + native controls
Need steps?       → ol.oj-steps + li.oj-step
Need an icon?      → Font Awesome
Need a color?      → use an oj token
Need app branding? → override --oj-accent
```
