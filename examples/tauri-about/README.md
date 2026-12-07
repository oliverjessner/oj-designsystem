# Tauri About window example

A frontend integration for an existing Tauri 2 desktop host. It opens one 420 × 460 logical-pixel window containing the public `createAboutPanel` component. Name and version are read with `getName()` and `getVersion()` inside the About webview.

The library remains framework-independent. Tauri APIs and the opener plugin are dependencies of this example, alongside the local `file:../..` library package. The example pins `@tauri-apps/api` 2.13.0 and `@tauri-apps/plugin-opener` 2.7.3.

## Frontend

Build the design system first. Then install this example's dependencies and build its two HTML entries:

```sh
# In the oj-designsystem repository:
npm run build
cd examples/tauri-about
npm install
npm run build
```

`vite.config.js` includes both `index.html` and `about.html`. The output contains both pages, shared bundled code/styles, local library fonts/icons and the blocking `about-appearance.js` asset. `npm run dev` uses `http://127.0.0.1:1420` with a strict port. These commands build or preview the frontend; native execution needs the Tauri host setup below.

In an existing app, copy the frontend files into its frontend source tree and merge both HTML entries into its Vite configuration. Keep the existing app's other entries and settings. The About page URL in `createAboutWindowManager` must match the emitted HTML path.

`main.js` creates one shared manager. Settings buttons or a frontend menu handler can call its `open()` method. Rapid calls share one pending operation; subsequent calls look up the window again so closing and reopening works. The manager waits for Tauri's creation/error events and a bounded frontend-ready handshake, then transfers the latest appearance, unminimizes, shows and focuses the window. An existing window receives the current appearance and is focused. Failures reject and release the pending operation so callers can retry. If a newly created page fails to start, its window is closed so the next attempt creates a fresh page; an existing window is preserved.

`app-config.js` owns the optional description, author, license, website and source-code URL. Customize those fields for the consuming app, and update the opener capability to match its links. The app name and version stay in the native app configuration and are never duplicated in frontend configuration.

## Native host

Keep the host's existing Tauri 2 setup and register the opener plugin. Add this dependency to its `src-tauri/Cargo.toml`:

```toml
[dependencies]
tauri-plugin-opener = "2"
```

Register it in the existing builder:

```rust
tauri::Builder::default()
    .plugin(tauri_plugin_opener::init())
    .run(tauri::generate_context!())
    .expect("error while running Tauri application");
```

Merge this frontend configuration into the host's `src-tauri/tauri.conf.json`; the paths below assume the host's `src-tauri` directory is inside this example directory:

```json
{
  "build": {
    "beforeDevCommand": "npm run dev",
    "devUrl": "http://127.0.0.1:1420",
    "beforeBuildCommand": "npm run build",
    "frontendDist": "../dist"
  },
  "app": {
    "windows": [{ "label": "main", "title": "Workspace" }],
    "security": { "capabilities": ["main-about", "about-panel"] }
  }
}
```

Preserve the host's other windows, security configuration and capabilities. The native `productName`/`version` fields supply the About metadata. Copy `capabilities/main-about.json` and `capabilities/about-panel.json` into `src-tauri/capabilities/`. Adapt the `main` and `oj-about` labels consistently if the app uses other labels. The capability details and official API references are in [the Tauri integration guide](../../docs/TAURI-ABOUT.md).

## Appearance and links

The opener reads its resolved `data-oj-theme`/`--oj-color-scheme` and computed `--oj-accent`. Both values are encoded into the local About URL. `public/about-appearance.js` validates and applies them in a blocking head script before CSS or body rendering. Keep this script before the module and avoid `async`, `defer` or `type="module"` on it. If the host has a strict CSP, allow this local script and the library's dynamic style properties according to that app's CSP policy.

The About page retains the opener's explicit scheme and accent; it does not resolve a new system or saved preference. When an existing window is opened again, a targeted Tauri event applies the opener's latest appearance. Native titlebar appearance is controlled by the app's OS/Tauri configuration. This example does not call `setTheme()`, whose native behavior can affect more than one window on some platforms.

Website and source-code actions pass the public component's validated URL to `openUrl` through `onOpenExternal`. The plugin opens the OS default browser. A rejected opener call emits `oj:openerror`; the example displays its error as text. No external page is loaded inside the About webview.

## Verification

The repository's unit tests cover window reuse, concurrent opens, creation/readiness failures, timeout cleanup, retry and exact appearance transfer using injected Tauri adapters. Package verification can build these frontend entries against a packed library. Native window creation, focus/minimization and OS-browser behavior still need acceptance in the consuming Tauri app on its supported platforms.
