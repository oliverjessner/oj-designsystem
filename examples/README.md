# External package consumers

All examples import only the `oli-designsystem` package exports. Their dependency is `file:../..`, so the library must be built first. They do not import `src` or embed library styles.

```sh
npm install
npm run build
cd examples/vanilla # or examples/website
npm install
npm run dev
```

Use `npm run build` inside an example to verify production bundling. After changing library source, run the root build again and restart the consumer preview if needed. The package verification script also installs the packed tarball in a separate temporary consumer.

## Vanilla desktop tool

[main.js](vanilla/main.js) imports the package and stylesheet, mounts [the header and workspace](vanilla/template.html), then starts `initTheme(document)` and `initOJ(root)`. Narrow the window to move navigation links into **More**. Toggle the theme and open **About this example** to see it in the dialog.

[demo.js](vanilla/demo.js) supplies the example's metadata, mounts the About dialog and opens it with the invoking button. The standalone app opens external links in a new tab. Storybook previews the URL locally. Call the function returned by `mountTool` when removing the view. It disposes the dialog, listeners and both initializers before clearing the markup.

The file queue reads names, types and sizes locally. Export only previews the result. No files are converted or uploaded.

## Other examples

The editorial example has a responsive site header, article, byline, tags, code, table, blockquote, callout, article/project cards, search, native form and footer. The form validates locally; it does not transmit messages.

The [Tauri About example](tauri-about/README.md) keeps `createAboutPanel` separate from native window management. It reads runtime metadata, inherits theme and accent, opens external links through the host's opener and reuses an existing About window. Its frontend build is checked by `npm run verify:consumer`; native behavior requires integration into a Tauri host.
