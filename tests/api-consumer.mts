import {
  createAboutModal,
  createAboutPanel,
  createAppSettings,
  initSidebars,
  setSidebarCollapsed,
  type SidebarChangeDetail,
  type AppLanguage,
} from 'oli-designsystem';

const appName = 'Example';
const website = 'https://example.org/';
const sourceCode = 'https://example.org/source';
const logo = './logo.png';
const settings = createAppSettings({ appName, logo });
const language: AppLanguage = settings.language();
const about = createAboutModal({ appName, language });
createAppSettings({
  appName,
  logo,
  root: document.body,
  theme: { storageKey: null },
  languageStorageKey: null,
  defaultLanguage: 'de',
  onAbout: (trigger) => about.open(trigger),
});
settings.dispose();
// @ts-expect-error AppSettings always needs the host logo.
createAppSettings({ appName });
// @ts-expect-error The built-in translations are German and English.
createAppSettings({ appName, logo, defaultLanguage: 'fr' });

createAboutPanel({ appName });
createAboutModal({ appName, website: null, sourceCode: '' });
createAboutPanel({
  appName,
  website,
  onOpenExternal(url) {
    window.open(url, '_blank', 'noopener,noreferrer');
  },
});
createAboutModal({ appName, sourceCode, async onOpenExternal() {} });

// @ts-expect-error A website action requires a host opener.
createAboutPanel({ appName, website });
// @ts-expect-error A source action requires a host opener.
createAboutPanel({ appName, sourceCode });
// @ts-expect-error The same requirement applies to the modal.
createAboutModal({ appName, website });
// @ts-expect-error A source action alone also needs an opener.
createAboutModal({ appName, sourceCode });

const sidebar = document.createElement('aside');
const disposeSidebar = initSidebars(sidebar, { storageKey: 'example.sidebar' });
sidebar.addEventListener('oj:sidebarchange', (event) => {
  const { collapsed } = (event as CustomEvent<SidebarChangeDetail>).detail;
  const changed: boolean = setSidebarCollapsed(sidebar, collapsed);
  console.log(changed);
});
// @ts-expect-error The API accepts a boolean, never a storage string.
setSidebarCollapsed(sidebar, 'false');
disposeSidebar();
