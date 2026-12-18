# Working on oliDesignsystem

Read [the architecture](docs/ARCHITECTURE.md), [the app integration guide](docs/AI-AGENTS.md) and [package.json](package.json) first. This repository maintains the framework-independent HTML/CSS/ESM package. Leave consumer repositories unchanged.

Keep public selectors, properties, data attributes and events namespaced. Use native semantics, scoped styles, shared tokens, independent semantic colors and literal text for untrusted values. Do not add a UI framework, CDN runtime dependency or consumer business logic. Font Awesome's official fa-* namespace is the documented third-party exception.

## Where to make changes

- Edit component CSS in `src/css/components/` and check its import in `src/css/styles.css`. Keep tokens in `src/css/tokens.css` aligned with [theming](docs/THEMING.md).
- Edit behavior in `src/js/`. Keep public exports in `index.js`, declarations in `index.d.ts` and the scoped initializers in `init.js` consistent with [the JS API](docs/JS-API.md).
- Pair component changes with the corresponding `stories/*.stories.js` and [component documentation](docs/COMPONENTS.md). Cover public behavior in `tests/*.test.js` and keyboard interaction in `tests/browser/*.spec.js`. Record public changes in [the changelog](docs/CHANGELOG.md).

## Verification

Use `npm run dev` for live Storybook previews. Run `npm run check` before handoff. It runs lint, formatting checks, unit tests, package and Storybook builds, browser tests, then package and consumer verification. See [development setup](README.md#storybook-and-development) for browser installation. Keep generated output out of commits.
