import { applyTheme, DEFAULT_THEME_STORAGE_KEY } from './theme.js';

// Optional, explicitly loaded classic head script. It applies only the scheme;
// the main ESM entry never initializes DOM or installs toggle listeners.
const document = globalThis.document;
if (document?.documentElement) {
  const script = document.currentScript;
  const preferred = script?.getAttribute('data-oj-theme-default');
  applyTheme(document, {
    storageKey:
      script?.getAttribute('data-oj-theme-storage-key') ||
      DEFAULT_THEME_STORAGE_KEY,
    defaultTheme: ['light', 'dark'].includes(preferred) ? preferred : 'system',
  });
}
