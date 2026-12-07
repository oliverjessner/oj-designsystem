import { cleanupAll, emit, listen, uniqueId } from './internal.js';

const defaultLabels = {
  version: 'Version',
  author: 'Author',
  license: 'License',
  website: 'Website',
  sourceCode: 'Source code',
};

function optionalString(value, name) {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'string')
    throw new TypeError(`AboutPanel ${name} must be a string.`);
  return value.trim() || undefined;
}

function externalURL(value, name) {
  const text = optionalString(value, name);
  if (!text) return undefined;
  let parsed;
  try {
    parsed = new URL(text);
  } catch {
    throw new TypeError(`AboutPanel ${name} needs an absolute HTTP(S) URL.`);
  }
  if (
    !/^https?:\/\/[^/?#\\]/i.test(text) ||
    /[\s\\\p{Cc}]/u.test(text) ||
    !['http:', 'https:'].includes(parsed.protocol) ||
    !parsed.hostname
  )
    throw new TypeError(`AboutPanel ${name} needs an absolute HTTP(S) URL.`);
  return text;
}

/** Create a self-owned information panel. External actions are delegated to the host. */
export function createAboutPanel(config) {
  if (typeof config?.appName !== 'string' || !config.appName.trim())
    throw new TypeError('AboutPanel needs a nonempty appName.');
  const appName = config.appName.trim();
  const headingLevel = config.headingLevel ?? 2;
  if (!Number.isInteger(headingLevel) || headingLevel < 1 || headingLevel > 6)
    throw new TypeError(
      'AboutPanel headingLevel must be an integer from 1 to 6.',
    );
  const content = {};
  for (const name of [
    'logo',
    'logoAlt',
    'version',
    'description',
    'author',
    'license',
  ])
    content[name] = optionalString(config[name], name);
  const urls = {
    website: externalURL(config.website, 'website'),
    sourceCode: externalURL(config.sourceCode, 'sourceCode'),
  };
  const onOpenExternal = config.onOpenExternal;
  if (
    (onOpenExternal !== undefined &&
      onOpenExternal !== null &&
      typeof onOpenExternal !== 'function') ||
    ((urls.website || urls.sourceCode) && typeof onOpenExternal !== 'function')
  )
    throw new TypeError(
      'AboutPanel external URLs require an onOpenExternal callback.',
    );
  if (
    config.labels !== undefined &&
    config.labels !== null &&
    (typeof config.labels !== 'object' || Array.isArray(config.labels))
  )
    throw new TypeError('AboutPanel labels must be an object.');
  const labels = {};
  for (const [name, fallback] of Object.entries(defaultLabels))
    labels[name] =
      optionalString(config.labels?.[name], `labels.${name}`) ?? fallback;
  const document = config.document ?? globalThis.document;
  if (!document?.createElement)
    throw new TypeError('AboutPanel needs a document to create its node.');

  const cleanup = [];
  let disposed = false;
  const element = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const node = element('section', 'oj-panel oj-about-panel');
  const identity = element('div', 'oj-about-panel-identity');
  if (content.logo) {
    const logo = element('img', 'oj-about-panel-logo');
    logo.src = content.logo;
    logo.alt = content.logoAlt ?? '';
    logo.width = 64;
    logo.height = 64;
    identity.append(logo);
  }
  const heading = element(
    `h${headingLevel}`,
    'oj-heading-2 oj-about-panel-title',
    appName,
  );
  heading.id = uniqueId(document, 'about-heading');
  node.setAttribute('aria-labelledby', heading.id);
  identity.append(heading);
  node.append(identity);
  if (content.description)
    node.append(
      element('p', 'oj-text oj-about-panel-description', content.description),
    );

  const metadata = element('dl', 'oj-about-panel-meta');
  for (const name of ['version', 'author', 'license']) {
    if (!content[name]) continue;
    const row = element('div', 'oj-about-panel-meta-row');
    const term = element('dt', '', labels[name]);
    const value = element('dd');
    if (name === 'version')
      value.append(
        element(
          'span',
          'oj-badge oj-badge-accent oj-about-panel-version',
          content[name],
        ),
      );
    else value.textContent = content[name];
    row.append(term, value);
    metadata.append(row);
  }
  if (metadata.childElementCount) node.append(metadata);

  const actions = element('div', 'oj-about-panel-actions');
  for (const [name, url] of Object.entries(urls)) {
    if (!url) continue;
    const button = element(
      'button',
      'oj-button oj-button-secondary oj-about-panel-action',
    );
    button.type = 'button';
    const icon = element('i', 'fa-solid fa-arrow-up-right-from-square');
    icon.setAttribute('aria-hidden', 'true');
    button.append(
      icon,
      element('span', 'oj-about-panel-action-label', labels[name]),
    );
    const reportError = (error) => {
      if (disposed) return;
      if (document.defaultView) emit(node, 'oj:openerror', { url, error });
      else {
        // Documents supplied by server renderers/createHTMLDocument can lack a Window.
        const event = document.createEvent('CustomEvent');
        event.initCustomEvent('oj:openerror', true, false, { url, error });
        node.dispatchEvent(event);
      }
    };
    listen(
      button,
      'click',
      () => {
        if (disposed) return;
        try {
          Promise.resolve(onOpenExternal(url)).catch(reportError);
        } catch (error) {
          reportError(error);
        }
      },
      cleanup,
    );
    actions.append(button);
  }
  if (actions.childElementCount) node.append(actions);

  const release = cleanupAll(cleanup);
  return {
    node,
    dispose() {
      if (disposed) return;
      disposed = true;
      release();
    },
  };
}
