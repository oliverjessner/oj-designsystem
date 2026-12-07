const validTheme = (value) => value === 'light' || value === 'dark';

export function validateAppearance(value, window = globalThis.window) {
  if (!value || !validTheme(value.theme))
    throw new TypeError('Expected a light or dark About window theme.');
  if (
    typeof value.accent !== 'string' ||
    value.accent.length > 256 ||
    !window.CSS.supports('color', value.accent)
  )
    throw new TypeError('Expected a valid About window accent color.');
  return { theme: value.theme, accent: value.accent };
}

export function readAppearance(root = document.documentElement) {
  const window = root.ownerDocument.defaultView;
  const style = window.getComputedStyle(root);
  return validateAppearance(
    {
      theme:
        root.closest('[data-oj-theme]')?.getAttribute('data-oj-theme') ??
        style.getPropertyValue('--oj-color-scheme').trim(),
      accent: style.getPropertyValue('--oj-accent').trim(),
    },
    window,
  );
}

export function applyAppearance(value, root = document.documentElement) {
  const appearance = validateAppearance(value, root.ownerDocument.defaultView);
  root.setAttribute('data-oj-theme', appearance.theme);
  root.style.setProperty('--oj-accent', appearance.accent);
  return appearance;
}

export function aboutUrl(page, appearance, parentLabel = 'main') {
  const query = new URLSearchParams({
    'oj-theme': appearance.theme,
    'oj-accent': appearance.accent,
    'oj-parent': parentLabel,
  });
  return `${page}?${query}`;
}
