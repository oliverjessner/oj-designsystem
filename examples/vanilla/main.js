import 'oli-designsystem/styles.css';
import { initOJ, initTheme } from 'oli-designsystem';
import markup from './template.html?raw';
import { setupTool } from './demo.js';
import './style.css';

function mountTool(root) {
  // Static template only. File names are rendered with textContent.
  root.innerHTML = markup;
  const cleanupTheme = initTheme(document);
  const cleanupOJ = initOJ(root);
  const cleanupDemo = setupTool(root, (url) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  });

  function unmount() {
    window.removeEventListener('pagehide', onPageHide);
    cleanupDemo();
    cleanupOJ();
    cleanupTheme();
    root.replaceChildren();
  }
  function onPageHide(event) {
    // Keep the mounted view intact in the browser's back/forward cache.
    if (!event.persisted) unmount();
  }
  window.addEventListener('pagehide', onPageHide);
  return unmount;
}

const unmount = mountTool(document.querySelector('#app'));
if (import.meta.hot) import.meta.hot.dispose(unmount);
