import { expect, userEvent, within } from 'storybook/test';
import { createAboutPanel } from 'oli-designsystem';
import { story } from './helpers.js';
import bulkpixelLogo from './assets/about/bulkpixel.png';
import pitcharyLogo from './assets/about/pitchary.png';
import rssLogo from './assets/about/no-bullshit-rss.png';
import pinefetchLogo from './assets/about/pinefetch.png';

export default { title: 'Components/AboutPanel' };

function example(config, caption) {
  return story('<div class="oj-stack"></div>', caption, (root) => {
    const host = root.querySelector('.oj-stack');
    const feedback = document.createElement('output');
    feedback.className = 'oj-helper';
    feedback.setAttribute('aria-label', 'External action preview');
    feedback.textContent = 'External actions are previewed locally.';
    const panel = createAboutPanel({
      ...config,
      onOpenExternal(url) {
        feedback.textContent = `Requested URL: ${url}`;
      },
    });
    host.append(panel.node);
    if (config.website || config.sourceCode) host.append(feedback);
    return () => panel.dispose();
  });
}

const versionCaption =
  'Illustrative metadata uses the checked Tauri version snapshot. Apps supply their installed version at runtime; external actions only update the preview below.';

export const BulkPixel = example(
  {
    appName: 'BulkPixel',
    logo: bulkpixelLogo,
    version: '3.2.1',
    description: 'A batch image converter for macOS.',
    author: 'Oliver Jessner',
    license: 'MIT',
    website: 'https://oliverjessner.at/bulkpixel',
    sourceCode: 'https://github.com/oliverjessner/bulkpixel',
  },
  versionCaption,
);
BulkPixel.name = 'BulkPixel';
BulkPixel.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await userEvent.click(
    canvas.getByRole('button', { name: 'Website', exact: true }),
  );
  await expect(
    canvas.getByRole('status', { name: 'External action preview' }),
  ).toHaveTextContent('Requested URL: https://oliverjessner.at/bulkpixel');
};

export const Pitchary = example(
  {
    appName: 'Pitchary',
    logo: pitcharyLogo,
    version: '1.1.0',
    description: 'Local single-user CRM for customers, services and sales',
    author: 'Oliver Jessner',
    license: 'MIT',
    website: 'https://github.com/oliverjessner/pitchary#readme',
    sourceCode: 'https://github.com/oliverjessner/pitchary',
  },
  versionCaption,
);

export const NoBullshitRSS = example(
  {
    appName: 'NO BULLSHIT RSS',
    logo: rssLogo,
    version: '2.2.0',
    description: 'RSS-based news aggregator',
    author: 'Oliver Jessner',
    license: 'MIT',
    website: 'https://oliverjessner.at/NO-BULLSHIT-RSS',
    sourceCode: 'https://github.com/oliverjessner/NO-BULLSHIT-RSS',
  },
  versionCaption,
);
NoBullshitRSS.name = 'NO BULLSHIT RSS';

export const PineFetch = example(
  {
    appName: 'PineFetch',
    logo: pinefetchLogo,
    version: '3.2.3',
    description:
      'A desktop app for acquiring and analyzing videos, audio and text.',
    author: 'Oliver Jessner',
    license: 'MIT',
    website: 'https://oliverjessner.at/pinefetch',
    sourceCode: 'https://github.com/oliverjessner/PineFetch',
  },
  versionCaption,
);
PineFetch.name = 'PineFetch';

export const Minimal = example(
  { appName: 'Local tool' },
  'Only the application name is required. Omitted metadata creates no empty rows, logo or action area.',
);

export const LongText = example(
  {
    appName: 'A workspace with a longer application name',
    version: '1.0.0-preview.20261207',
    description:
      'Descriptions and metadata remain readable in narrow windows. Long values wrap without changing the shared typography or component colors.',
    author: 'A longer author or organization name supplied by the host app',
    website: 'https://example.com/application',
    sourceCode: 'https://example.com/application/source',
    labels: {
      version: 'Application version',
      author: 'Maintained by',
      website: 'Open the application website',
      sourceCode: 'View the source code repository',
    },
  },
  'Localized labels and longer text use the same component. The host owns the action callback; this story displays the requested URL as plain text.',
);
