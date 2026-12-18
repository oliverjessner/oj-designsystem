import { fileURLToPath } from 'node:url';

export default {
  stories: ['../stories/**/*.stories.js'],
  addons: ['@storybook/addon-a11y'],
  framework: '@storybook/html-vite',
  core: { disableTelemetry: true },
  viteFinal(config, { configType }) {
    const dev = configType === 'DEVELOPMENT';
    const aliases = Array.isArray(config.resolve?.alias)
      ? [...config.resolve.alias]
      : Object.entries(config.resolve?.alias || {}).map(
          ([find, replacement]) => ({
            find,
            replacement,
          }),
        );
    // Resolve package-relative font URLs from the local build inputs in dev.
    if (dev)
      aliases.unshift({
        find: /^\.\/assets\/fonts\/((comfortaa|jetbrains-mono)-.*\.woff2)$/,
        replacement: '@fontsource-variable/$2/files/$1',
      });
    config.resolve = {
      ...config.resolve,
      alias: [
        {
          find: /^oli-designsystem\/styles\.css$/,
          replacement: fileURLToPath(
            new URL(dev ? './dev.css' : '../dist/styles.css', import.meta.url),
          ),
        },
        {
          find: /^oli-designsystem$/,
          replacement: fileURLToPath(
            new URL(
              dev ? '../src/js/index.js' : '../dist/index.js',
              import.meta.url,
            ),
          ),
        },
        ...aliases,
      ],
    };
    return config;
  },
};
