// Storybook product metadata; consumers continue to configure --oj-accent.
export const PRODUCT_ACCENTS = Object.freeze(
  [
    {
      value: 'bulkpixel',
      title: 'BulkPixel',
      dark: '#22C55E',
      light: '#22C55E',
    },
    { value: 'pitchary', title: 'Pitchary', dark: '#4D8DFF', light: '#4D8DFF' },
    {
      value: 'no-bullshit-rss',
      title: 'NO BULLSHIT RSS',
      dark: '#FEDD3E',
      light: '#FEDD3E',
    },
    {
      value: 'pinefetch',
      title: 'PineFetch',
      dark: '#5AF4D4',
      light: '#007D68',
    },
  ].map((preset) => Object.freeze(preset)),
);

export function resolveAccent(value, theme) {
  const preset =
    PRODUCT_ACCENTS.find((candidate) => candidate.value === value) ??
    PRODUCT_ACCENTS[0];
  return preset[theme === 'light' ? 'light' : 'dark'];
}
