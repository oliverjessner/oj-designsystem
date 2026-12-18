import { cleanupAll } from './internal.js';
import { initAppHeaders } from './app-header.js';
import { initSidebars } from './sidebar.js';
import { initTabs } from './tabs.js';
import { initDialogs } from './dialog.js';
import { initDropdowns } from './dropdown.js';
import { initTooltips } from './tooltip.js';
import { initCountUps } from './count-up.js';
import { initVideoPreviews } from './video-preview.js';

/** Explicit, scoped progressive enhancement; no global app state. */
export function initOJ(root) {
  return cleanupAll([
    initAppHeaders(root),
    initSidebars(root),
    initTabs(root),
    initDropdowns(root),
    initTooltips(root),
    initDialogs(root),
    initCountUps(root),
    initVideoPreviews(root),
  ]);
}
