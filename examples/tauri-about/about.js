import 'oli-designsystem/styles.css';
import { createAboutPanel } from 'oli-designsystem';
import { getName, getVersion } from '@tauri-apps/api/app';
import { emitTo } from '@tauri-apps/api/event';
import { getCurrentWebviewWindow } from '@tauri-apps/api/webviewWindow';
import { openUrl } from '@tauri-apps/plugin-opener';
import { applyAppearance } from './appearance.js';
import {
  ABOUT_APPEARANCE,
  ABOUT_READY,
  ABOUT_REQUEST_READY,
} from './window-manager.js';
import { ABOUT_CONTENT } from './app-config.js';
import './style.css';

const current = getCurrentWebviewWindow();
const query = new URLSearchParams(location.search);
const parentLabel = query.get('oj-parent') || 'main';
const status = document.querySelector('[data-oj-example-status]');
const stops = [];
const releaseListeners = () => {
  while (stops.length) stops.pop()();
};
let panel;
let ready = false;
const report = (error) => {
  status.textContent = error instanceof Error ? error.message : String(error);
};
const announce = (error) =>
  emitTo(parentLabel, ABOUT_READY, {
    label: current.label,
    ...(error ? { error: String(error) } : {}),
  });

try {
  stops.push(
    await current.listen(ABOUT_APPEARANCE, ({ payload }) => {
      try {
        applyAppearance(payload);
      } catch (error) {
        report(error);
      }
    }),
  );
  stops.push(
    await current.listen(ABOUT_REQUEST_READY, () => {
      if (ready) announce().catch(report);
    }),
  );
  const [appName, version] = await Promise.all([getName(), getVersion()]);
  panel = createAboutPanel({
    ...ABOUT_CONTENT,
    appName,
    version,
    headingLevel: 1,
    onOpenExternal: openUrl,
  });
  panel.node.addEventListener('oj:openerror', ({ detail }) =>
    report(detail.error),
  );
  document.querySelector('main').prepend(panel.node);
  document.title = `About ${appName}`;
  ready = true;
  await announce();
} catch (error) {
  releaseListeners();
  report(error);
  await announce(error).catch(report);
}
window.addEventListener('pagehide', () => {
  releaseListeners();
  panel?.dispose();
});
