import { expect, userEvent, within } from 'storybook/test';
import { createAboutModal } from 'oli-designsystem';
import { story } from './helpers.js';
import { resolveAccent } from '../.storybook/accents.js';
import bulkpixelLogo from './assets/about/bulkpixel.png';
import pitcharyLogo from './assets/about/pitchary.png';
import rssLogo from './assets/about/no-bullshit-rss.png';

export default { title: 'Components/AboutModal' };

function example(config, theme) {
  const result = story(
    '<div class="oj-stack"><button class="oj-button oj-button-secondary" type="button">About</button><output class="oj-helper" aria-label="External action preview">External actions are previewed locally.</output></div>',
    'Shared frame, spacing and actions. Illustrative metadata; apps supply their installed version. Escape or Close returns focus to About.',
    (root) => {
      if (theme) root.setAttribute('data-oj-theme', theme);
      const trigger = root.querySelector('button');
      const output = root.querySelector('output');
      const about = createAboutModal({
        ...config,
        onOpenExternal(url) {
          output.textContent = `Requested URL: ${url}`;
        },
      });
      root.append(about.node);
      const open = () => about.open(trigger);
      trigger.addEventListener('click', open);
      return () => {
        trigger.removeEventListener('click', open);
        about.dispose();
      };
    },
  );
  result.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: 'About', exact: true });
    await userEvent.click(trigger);
    const dialog = canvas.getByRole('dialog', { name: config.appName });
    await expect(dialog).toBeVisible();
    const close = within(dialog).getByRole('button', {
      name: config.language === 'de' ? 'Schließen' : 'Close',
      exact: true,
    });
    await expect(close).toHaveFocus();
    if (config.website) {
      await userEvent.click(
        within(dialog).getByRole('button', { name: 'Website', exact: true }),
      );
      await expect(
        canvas.getByRole('status', {
          name: 'External action preview',
          hidden: true,
        }),
      ).toHaveTextContent(`Requested URL: ${config.website}`);
    }
    await userEvent.click(close);
    await expect(trigger).toHaveFocus();
    await userEvent.click(trigger);
  };
  return result;
}

const bulkpixel = {
  appName: 'BulkPixel',
  logo: bulkpixelLogo,
  version: '3.2.1',
  description: 'A batch image converter for macOS.',
  author: 'Oliver Jessner',
  license: 'MIT',
  website: 'https://oliverjessner.at/bulkpixel',
  sourceCode: 'https://github.com/oliverjessner/bulkpixel',
  accent: resolveAccent('bulkpixel', 'dark'),
};

export const BulkPixel = example(bulkpixel);
BulkPixel.name = 'BulkPixel';
export const Pitchary = example({
  ...bulkpixel,
  appName: 'Pitchary',
  logo: pitcharyLogo,
  version: '1.1.0',
  description: 'Local single-user CRM for customers, services and sales.',
  website: 'https://github.com/oliverjessner/pitchary#readme',
  sourceCode: 'https://github.com/oliverjessner/pitchary',
  accent: resolveAccent('pitchary', 'dark'),
});
export const NoBullshitRSS = example({
  ...bulkpixel,
  appName: 'NO BULLSHIT RSS',
  logo: rssLogo,
  version: '2.2.0',
  description: 'RSS-based news aggregator.',
  website: 'https://oliverjessner.at/NO-BULLSHIT-RSS',
  sourceCode: 'https://github.com/oliverjessner/NO-BULLSHIT-RSS',
  accent: resolveAccent('no-bullshit-rss', 'dark'),
});
NoBullshitRSS.name = 'NO BULLSHIT RSS';
export const Light = example(bulkpixel, 'light');
export const Dark = example(bulkpixel, 'dark');
export const Minimal = example({ appName: 'Local tool' });
export const LongText = example({
  ...bulkpixel,
  appName: 'A workspace with a longer application name',
  version: '1.0.0-preview.20261207',
  description:
    'Long descriptions and metadata wrap in narrow windows. The complete dialog scrolls when the window is short, keeping every action reachable.',
  author: 'A longer author or organization name supplied by the host app',
});
export const German = example({ ...bulkpixel, language: 'de' });
