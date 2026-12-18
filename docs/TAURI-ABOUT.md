# About panels in Tauri 2

Use `createAboutPanel` for the shared HTML/CSS content and keep native window management in the consuming app. The complete [Tauri About example](https://github.com/oliverjessner/oliDesignsystem/tree/main/examples/tauri-about) contains two Vite HTML entries, a reusable window manager and narrow capability files. It imports the public package exports and adds no Tauri dependency to the design-system runtime.

## Runtime metadata and external actions

The About frontend reads the app's own name and version at runtime:

```js
import { createAboutPanel } from 'oli-designsystem';
import { getName, getVersion } from '@tauri-apps/api/app';
import { openUrl } from '@tauri-apps/plugin-opener';

const [appName, version] = await Promise.all([getName(), getVersion()]);
const about = createAboutPanel({
  appName,
  version,
  headingLevel: 1,
  onOpenExternal: openUrl,
  // Add this app's optional logo, description, author, license and link URLs.
});
document.querySelector('main').append(about.node);
// about.dispose() before replacing/removing this owned panel.
```

`getName()` and `getVersion()` return native application metadata; the frontend needs no copied app-version string. The opener plugin needs both its JavaScript package and Rust registration. External actions are native buttons owned by the shared component; `onOpenExternal` passes their URL to the OS browser. A rejection emits `oj:openerror` with `{ url, error }`, allowing the consuming app to show a plain-text error. See the [app API](https://v2.tauri.app/reference/javascript/api/namespaceapp/) and [opener setup and scopes](https://v2.tauri.app/plugin/opener/).

## One reusable native window

The example's `createAboutWindowManager` receives the Tauri adapters so its behavior can be tested independently. It uses `WebviewWindow.getByLabel('oj-about')` before constructing a new window. A module-owned pending promise coalesces rapid requests. Each creation starts hidden at 420 × 460 logical pixels and waits for `tauri://created` or `tauri://error`. A separate ready handshake confirms that the frontend has installed its appearance listener and loaded native metadata; both waits have a timeout and release their listeners.

The manager then sends the latest appearance with targeted `emitTo`, calls `unminimize()`, `show()` and `setFocus()`, and returns the handle. Reopening an existing window uses the same path without constructing a duplicate. Failures reject and clear the pending operation, allowing retry. A newly created window is closed after a failed startup so the next attempt reloads the frontend and native metadata; existing windows are preserved. Call `dispose()` when the owning main frontend is disposed. The [WebviewWindow API](https://v2.tauri.app/reference/javascript/api/namespacewebviewwindow/) documents construction/events and inherited window/webview methods; [targeted events](https://v2.tauri.app/reference/javascript/api/namespaceevent/#emitto) keep appearance messages scoped to the intended window.

The About page receives the opener's resolved scheme and computed accent through its local URL. Its blocking `about-appearance.js` head script validates `light`/`dark` and the CSS color before applying them, so its first rendered content uses the opener's appearance. It keeps that explicit choice rather than independently applying a system preference. Reopening sends the opener's latest appearance again. This controls the content theme; the app retains control over native titlebars and OS appearance.

## Required capabilities

Copy the two reviewed JSON examples from `examples/tauri-about/capabilities/` into the native host's `src-tauri/capabilities/`, then merge their identifiers into its security configuration. Grant them only to the local `main` and `oj-about` windows. The example pins the JavaScript SDK to 2.13.0 and opener guest package to 2.7.3; its permission names were checked against the current official [core permission table](https://v2.tauri.app/reference/acl/core-permissions/).

| Invoking window    | API or purpose                                           | Permission                                                    |
| ------------------ | -------------------------------------------------------- | ------------------------------------------------------------- |
| `main`             | `WebviewWindow.getByLabel()` (uses the all-window query) | `core:window:allow-get-all-windows`                           |
| `main`             | `new WebviewWindow(...)`                                 | `core:webview:allow-create-webview-window`                    |
| `main`             | `unminimize()`                                           | `core:window:allow-unminimize`                                |
| `main`             | `show()`                                                 | `core:window:allow-show`                                      |
| `main`             | Close a newly created window after startup failure       | `core:window:allow-close`                                     |
| `main`             | `WebviewWindow.setFocus()` in the pinned SDK             | `core:window:allow-set-focus`                                 |
| `main`, `oj-about` | Ready-handshake and appearance listeners                 | `core:event:allow-listen`, `core:event:allow-unlisten`        |
| `main`, `oj-about` | Targeted handshake/appearance messages                   | `core:event:allow-emit-to`                                    |
| `oj-about`         | `getName()`                                              | `core:app:allow-name`                                         |
| `oj-about`         | `getVersion()`                                           | `core:app:allow-version`                                      |
| `oj-about`         | `openUrl()`                                              | `opener:allow-open-url` with explicit HTTPS URL allow entries |

The pinned SDK applies `Window` methods before `Webview` methods and preserves existing methods, so `WebviewWindow.setFocus()` calls the native `plugin:window|set_focus` command. Its capability is `core:window:allow-set-focus`. Check the packaged SDK implementation when changing versions, alongside the [window focus reference](https://v2.tauri.app/reference/javascript/api/namespacewindow/#setfocus). Creating an ordinary WebviewWindow is stable and requires no `unstable` Cargo feature. The [opener capability](https://github.com/oliverjessner/oliDesignsystem/blob/main/examples/tauri-about/capabilities/about-panel.json) lists only the example's two HTTPS destinations; replace those entries together with the app's content URLs. Additional app commands can retain their own existing capabilities.

## Vite and native setup

Keep `index.html` and `about.html` in the frontend build's input map. The example uses Vite's `build.rolldownOptions.input` with both HTML files and keeps `about-appearance.js` in `public/` so it is copied as a local classic script. Native production loads `about.html` from the generated frontend distribution; development uses the same local route on the configured Vite server. Tauri's [Vite guide](https://v2.tauri.app/start/frontend/vite/) describes `devUrl`, `frontendDist` and the build/dev commands.

Register `tauri_plugin_opener::init()` in the host's existing `tauri::Builder` and add `tauri-plugin-opener = "2"` to its Cargo dependencies. The example README contains the exact builder and configuration snippets. Preserve the host's product metadata, other windows, CSP and existing capabilities when integrating this frontend.

Frontend builds, stubbed lifecycle tests and browser checks make the example reviewable. Native window creation, actual OS focus/minimization and default-browser launching require a Tauri host acceptance run; a browser preview alone cannot verify those OS behaviors.
