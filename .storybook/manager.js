import { addons } from 'storybook/manager-api';
import { create } from 'storybook/theming';

const brandTitle = 'oliDesignsystem';
addons.setConfig({
  theme: create({
    base: 'light',
    brandTitle,
    brandUrl: 'https://github.com/oliverjessner/oliDesignsystem',
  }),
});

// Storybook rewrites the tab title on navigation independently of its theme.
function brandPage() {
  if (document.title.endsWith('Storybook')) {
    document.title = document.title.replace(/Storybook$/, brandTitle);
  }
}
brandPage();
new MutationObserver(brandPage).observe(document.querySelector('title'), {
  childList: true,
});
