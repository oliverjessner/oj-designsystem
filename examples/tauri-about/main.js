import 'oli-designsystem/styles.css';
import { initTheme } from 'oli-designsystem';
import { WebviewWindow } from '@tauri-apps/api/webviewWindow';
import { emitTo, listen } from '@tauri-apps/api/event';
import { readAppearance } from './appearance.js';
import { createAboutWindowManager } from './window-manager.js';
import './style.css';

const cleanupTheme = initTheme();
const about = createAboutWindowManager({
  WebviewWindow,
  emitTo,
  listen,
  getAppearance: () => readAppearance(),
});
const button = document.querySelector('[data-oj-example-about]');
const status = document.querySelector('[data-oj-example-status]');
const open = async () => {
  status.textContent = '';
  try {
    await about.open();
  } catch (error) {
    status.textContent = error instanceof Error ? error.message : String(error);
  }
};
button.addEventListener('click', open);
window.addEventListener('pagehide', () => {
  button.removeEventListener('click', open);
  about.dispose();
  cleanupTheme();
});
