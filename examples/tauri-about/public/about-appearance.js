// Explicit blocking head script: apply the opener's appearance before CSS/body.
(() => {
  const query = new URLSearchParams(location.search);
  const theme = query.get('oj-theme');
  const accent = query.get('oj-accent');
  const root = document.documentElement;
  if (theme === 'light' || theme === 'dark') root.dataset.ojTheme = theme;
  if (accent && accent.length <= 256 && CSS.supports('color', accent))
    root.style.setProperty('--oj-accent', accent);
})();
