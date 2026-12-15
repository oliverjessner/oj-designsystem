import { createAboutPanel } from './about-panel.js';
import { closeDialog, initDialogs, openDialog } from './dialog.js';

/** Create an unmounted, self-owned About dialog with a fixed shared composition. */
export function createAboutModal(config) {
  const document = config?.document ?? globalThis.document;
  const german = config?.language === 'de';
  let accent = config?.accent;
  if (accent !== undefined && accent !== null) {
    if (typeof accent !== 'string' || !accent.trim())
      throw new TypeError('AboutModal accent must be a CSS color.');
    accent = accent.trim();
    const probe = document?.createElement('span');
    if (probe) probe.style.color = accent;
    if (!probe?.style.color)
      throw new TypeError('AboutModal accent must be a CSS color.');
  }
  // Deliberately pass only content and host policy. Labels, heading semantics,
  // icons and button order belong to the shared modal, never to an app preset.
  const panel = createAboutPanel({
    appName: config?.appName,
    logo: config?.logo,
    logoAlt: config?.logoAlt,
    version: config?.version,
    description: config?.description,
    author: config?.author,
    license: config?.license,
    website: config?.website,
    sourceCode: config?.sourceCode,
    onOpenExternal: config?.onOpenExternal,
    labels: german
      ? { author: 'Autor', license: 'Lizenz', sourceCode: 'Quellcode' }
      : undefined,
    document,
  });
  const node = document.createElement('dialog');
  node.lang = german ? 'de' : 'en';
  node.className = 'oj-dialog oj-theme oj-about-modal';
  node.setAttribute('data-oj-dialog', '');
  node.setAttribute(
    'aria-labelledby',
    panel.node.getAttribute('aria-labelledby'),
  );
  if (accent) node.style.setProperty('--oj-accent', accent);
  // The dialog supplies the single accessible name and frame.
  panel.node.removeAttribute('aria-labelledby');
  let actions = panel.node.querySelector('.oj-about-panel-actions');
  if (!actions) {
    actions = document.createElement('div');
    actions.className = 'oj-about-panel-actions';
    panel.node.append(actions);
  }
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'oj-button oj-button-secondary oj-about-panel-action';
  close.setAttribute('data-oj-dialog-close', 'close');
  close.autofocus = true;
  const icon = document.createElement('i');
  icon.className = 'fa-solid fa-xmark';
  icon.setAttribute('aria-hidden', 'true');
  const label = document.createElement('span');
  label.className = 'oj-about-panel-action-label';
  label.textContent = german ? 'Schließen' : 'Close';
  close.append(icon, label);
  actions.append(close);
  node.append(panel.node);

  const cleanupDialog = initDialogs(node);
  let disposed = false;
  return {
    node,
    open(trigger) {
      if (disposed) throw new Error('AboutModal has been disposed.');
      if (!node.open) node.returnValue = '';
      return openDialog(node, { trigger });
    },
    close() {
      if (!disposed) closeDialog(node, 'close');
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      panel.dispose();
      cleanupDialog();
    },
  };
}
