import { createAboutModal } from './about-modal.js';
import {
  cleanupAll,
  emit,
  listen,
  ownerDocument,
  uniqueId,
} from './internal.js';
import { connectTheme } from './theme.js';

const labels = {
  en: {
    title: 'Settings',
    appearance: 'Appearance',
    themeHint: 'Follow the system or choose a theme.',
    system: 'System',
    light: 'Light',
    dark: 'Dark',
    language: 'Language',
    languageHint: 'Changes apply immediately.',
    about: 'About',
    warning: 'Changes could not be saved. They apply only to this session.',
  },
  de: {
    title: 'Einstellungen',
    appearance: 'Darstellung',
    themeHint: 'Folge dem System oder wähle ein Design.',
    system: 'System',
    light: 'Hell',
    dark: 'Dunkel',
    language: 'Sprache',
    languageHint: 'Änderungen gelten sofort.',
    about: 'Über',
    warning:
      'Änderungen konnten nicht gespeichert werden. Sie gelten nur für diese Sitzung.',
  },
};

function initialLanguage(window, key, fallback) {
  if (key !== null) {
    try {
      const language = window.localStorage.getItem(key);
      if (language === 'de' || language === 'en') return language;
    } catch {
      // Storage may be unavailable in an embedded webview.
    }
  }
  return fallback;
}

/** Build an unmounted settings view for one application theme scope. */
export function createAppSettings(config) {
  for (const key of ['appName', 'logo']) {
    if (typeof config?.[key] !== 'string' || !config[key].trim())
      throw new TypeError(`AppSettings needs a nonempty ${key}.`);
  }
  const {
    root = globalThis.document,
    onAbout,
    languageStorageKey = 'oj-language',
  } = config;
  const document = ownerDocument(root);
  const window = document?.defaultView;
  if (!window || (root.nodeType !== 9 && root.nodeType !== 1))
    throw new TypeError('AppSettings needs a document or element root.');
  if (onAbout !== undefined && typeof onAbout !== 'function')
    throw new TypeError('AppSettings onAbout must be a function.');
  if (config.version != null && typeof config.version !== 'string')
    throw new TypeError('AppSettings version must be a string.');
  const appName = config.appName.trim();
  const logo = config.logo.trim();
  const version = config.version?.trim();
  const lang = root.closest?.('[lang]')?.lang || document.documentElement.lang;
  const fallback =
    config.defaultLanguage ?? (/^de(-|$)/i.test(lang) ? 'de' : 'en');
  if (fallback !== 'de' && fallback !== 'en')
    throw new TypeError('AppSettings defaultLanguage must be en or de.');
  let language = initialLanguage(window, languageStorageKey, fallback);
  const cleanup = [];
  const text = {};
  const element = (tag, className, key) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (key) text[key] = node;
    return node;
  };
  const named = (tag, className, key) => {
    const node = element(tag, className, key);
    node.id = uniqueId(document, key);
    return node;
  };

  const node = element('section', 'oj-app-settings');
  const title = named('h1', 'oj-heading-2', 'title');
  node.setAttribute('aria-labelledby', title.id);
  const panel = element('div', 'oj-panel');
  node.append(title, panel);

  function group(parent, key, hintKey, className, choices) {
    const heading = named('h2', 'oj-heading-3', key);
    const hint = named('p', 'oj-helper', hintKey);
    const copy = element('div');
    copy.append(heading, hint);
    const options = element('div', className);
    options.setAttribute('role', 'radiogroup');
    options.setAttribute('aria-labelledby', heading.id);
    options.setAttribute('aria-describedby', hint.id);
    parent.append(copy, options);
    const inputs = {};
    for (const value of choices) {
      const label = element('label');
      const radio = element('input');
      radio.type = 'radio';
      radio.name = heading.id;
      radio.value = value;
      inputs[value] = radio;
      label.append(radio);
      if (key === 'appearance') {
        radio.className = 'oj-sr-only';
        const preview = element('span', 'oj-app-settings-preview');
        preview.dataset.ojPreview = value;
        preview.setAttribute('aria-hidden', 'true');
        label.append(preview, element('span', '', value));
      } else {
        const name = element('span');
        name.lang = value;
        name.textContent = value === 'de' ? 'Deutsch' : 'English';
        label.append(name);
      }
      options.append(label);
    }
    return inputs;
  }

  const themes = group(
    panel,
    'appearance',
    'themeHint',
    'oj-app-settings-themes',
    ['system', 'light', 'dark'],
  );
  const row = element('div', 'oj-app-settings-row');
  const languages = group(row, 'language', 'languageHint', 'oj-segmented', [
    'en',
    'de',
  ]);
  const warning = element('p', 'oj-inline-message', 'warning');
  warning.setAttribute('role', 'status');
  warning.dataset.ojKind = 'warning';
  warning.hidden = true;
  panel.append(row, warning);

  const info = element('div', 'oj-panel oj-app-settings-row');
  const identity = element('div', 'oj-app-settings-identity');
  const image = element('img');
  image.src = logo;
  image.alt = '';
  image.width = image.height = 40;
  const metadata = element('div');
  const name = element('h2', 'oj-heading-3');
  name.textContent = appName;
  metadata.append(name);
  if (version) {
    const caption = element('p', 'oj-caption');
    caption.textContent = version;
    metadata.append(caption);
  }
  identity.append(image, metadata);
  const trigger = element('button', 'oj-button oj-button-secondary');
  trigger.type = 'button';
  info.append(identity, trigger);
  node.append(info);

  let about;
  function disposeAbout() {
    about?.dispose();
    about?.node.remove();
    about = undefined;
  }
  cleanup.push(disposeAbout);
  if (!onAbout) trigger.setAttribute('aria-haspopup', 'dialog');
  listen(
    trigger,
    'click',
    () => {
      if (onAbout) return onAbout(trigger);
      if (!about) {
        about = createAboutModal({
          appName,
          logo,
          version,
          language,
          document,
        });
        node.append(about.node);
      }
      about.open(trigger);
    },
    cleanup,
  );

  function translate() {
    node.lang = language;
    languages[language].checked = true;
    const copy = labels[language];
    for (const [key, label] of Object.entries(text))
      label.textContent = copy[key];
    trigger.textContent = `${copy.about} ${appName}`;
  }
  translate();

  const unsaved = new Set();
  function report(key, saved) {
    if (saved) unsaved.delete(key);
    else unsaved.add(key);
    warning.hidden = !unsaved.size;
  }
  const theme = connectTheme(root, config.theme, (value) => {
    themes[value].checked = true;
  });
  cleanup.push(theme.dispose);
  for (const [value, radio] of Object.entries(themes)) {
    listen(
      radio,
      'change',
      () => report('theme', theme.choose(value)),
      cleanup,
    );
  }
  for (const [value, radio] of Object.entries(languages)) {
    listen(
      radio,
      'change',
      () => {
        language = value;
        disposeAbout();
        translate();
        if (languageStorageKey !== null) {
          try {
            window.localStorage.setItem(languageStorageKey, language);
            report('language', true);
          } catch {
            report('language', false);
          }
        }
        emit(node, 'oj:languagechange', { language });
      },
      cleanup,
    );
  }
  return { node, language: () => language, dispose: cleanupAll(cleanup) };
}
