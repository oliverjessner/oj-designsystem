import { createAppSettings } from 'oli-designsystem';
import { story } from './helpers.js';
import bulkpixelLogo from './assets/about/bulkpixel.png';
import pitcharyLogo from './assets/about/pitchary.png';

export default { title: 'Components/AppSettings' };

function example(config, defaultTheme) {
  return story('', '', (root) => {
    root.classList.add('oj-root');
    root.style.paddingBlock = 'var(--oj-space-5)';
    const settings = createAppSettings({
      ...config,
      root,
      theme: { defaultTheme, storageKey: null },
      languageStorageKey: null,
    });
    root.append(settings.node);
    return settings.dispose;
  });
}

export const BulkPixel = example(
  {
    appName: 'BulkPixel',
    logo: bulkpixelLogo,
    version: '3.3.0',
    defaultLanguage: 'de',
  },
  'dark',
);
BulkPixel.name = 'BulkPixel';

export const Pitchary = example(
  {
    appName: 'Pitchary',
    logo: pitcharyLogo,
  },
  'light',
);
