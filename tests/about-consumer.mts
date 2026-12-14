import { createAboutModal, createAboutPanel } from 'oj-designsystem';

const appName = 'Example';
const website = 'https://example.org/';
const sourceCode = 'https://example.org/source';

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
