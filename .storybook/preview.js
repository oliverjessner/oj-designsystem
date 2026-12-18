import 'oli-designsystem/styles.css';
import { applyTheme, initOJ, initTheme } from 'oli-designsystem';
import { useEffect, useGlobals, useMemo } from 'storybook/preview-api';
import './preview.css';
import { PRODUCT_ACCENTS, resolveAccent } from './accents.js';

document.title = 'oliDesignsystem';

const controllerCleanups = new WeakMap();
const appliedThemeGlobals = new WeakMap();
const selectedAccentGlobals = new WeakMap();

export default {
  globalTypes: {
    theme: {
      description: 'Light or dark appearance',
      toolbar: {
        title: 'Theme',
        icon: 'circlehollow',
        dynamicTitle: true,
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
      },
    },
    accent: {
      description: 'Product accent: only --oj-accent changes',
      toolbar: {
        title: 'Accent',
        icon: 'paintbrush',
        dynamicTitle: true,
        items: PRODUCT_ACCENTS.map(({ value, title }) => ({ value, title })),
      },
    },
  },
  initialGlobals: { accent: 'bulkpixel', theme: 'dark' },
  parameters: {
    layout: 'fullscreen',
    a11y: { test: 'error' },
    options: {
      storySort: {
        order: [
          'Introduction',
          'Foundations',
          'Components',
          'Website',
          'Patterns',
          'Examples',
        ],
      },
    },
    viewport: {
      options: {
        desktop: {
          name: 'Desktop · 1440',
          styles: { width: '1440px', height: '900px' },
          type: 'desktop',
        },
        laptop: {
          name: 'Laptop · 1024',
          styles: { width: '1024px', height: '768px' },
          type: 'desktop',
        },
        tablet: {
          name: 'Tablet · 768',
          styles: { width: '768px', height: '1024px' },
          type: 'tablet',
        },
        mobile: {
          name: 'Mobile · 390',
          styles: { width: '390px', height: '844px' },
          type: 'mobile',
        },
      },
    },
  },
  decorators: [
    (Story, context) => {
      // Addon and play state updates can render again without changing the
      // component. Keep that DOM and its controller stable until inputs change.
      const [globals, updateGlobals] = useGlobals();
      const selectedTheme = globals.theme === 'light' ? 'light' : 'dark';
      const argsKey = JSON.stringify(context.args);
      const wrapper = useMemo(() => {
        const element = document.createElement('div');
        element.className = 'oj-root oj-story-wrapper';
        element.dataset.ojTheme = selectedTheme;
        return element;
      }, [context.id, argsKey]);
      // Keep the current selection outside the initialization closure, so a
      // later canvas toggle resolves the latest product's theme variant.
      selectedAccentGlobals.set(wrapper, globals.accent);
      wrapper.style.setProperty(
        '--oj-accent',
        resolveAccent(globals.accent, wrapper.dataset.ojTheme),
      );
      const story = Story();
      if (!wrapper.childNodes.length) {
        if (typeof story === 'string') wrapper.innerHTML = story;
        else wrapper.append(story);
        // Storybook can start play before hook effects run. Initialize the
        // scoped DOM immediately; listeners remain valid once it is mounted.
        const cleanupTheme = initTheme(wrapper, {
          storageKey: null,
          defaultTheme: selectedTheme,
        });
        const cleanupUI = initOJ(wrapper);
        appliedThemeGlobals.set(wrapper, selectedTheme);
        const syncToolbar = (event) => {
          if (event.target !== wrapper) return;
          wrapper.style.setProperty(
            '--oj-accent',
            resolveAccent(
              selectedAccentGlobals.get(wrapper),
              event.detail.theme,
            ),
          );
          if (event.detail.source === 'toggle')
            updateGlobals({ theme: event.detail.theme });
        };
        // Observe user choices after initialization; nested explicit theme
        // scopes keep their own state and never update the global toolbar.
        wrapper.addEventListener('oj:themechange', syncToolbar);
        controllerCleanups.set(wrapper, () => {
          wrapper.removeEventListener('oj:themechange', syncToolbar);
          cleanupUI();
          cleanupTheme();
        });
      } else if (story instanceof Element && !wrapper.contains(story)) {
        // Story() still runs so nested decorators keep their hook lifecycle.
        // Dispose handlers on the unused fresh demo instead of leaking them.
        story.ojStoryCleanup?.();
        story
          .querySelectorAll('.oj-story-demo')
          .forEach((element) => element.ojStoryCleanup?.());
      }
      // An addon rerender must not reset a canvas choice while its globals
      // update is in flight. Only an observed global change applies a theme.
      if (appliedThemeGlobals.get(wrapper) !== selectedTheme) {
        appliedThemeGlobals.set(wrapper, selectedTheme);
        applyTheme(wrapper, { storageKey: null, defaultTheme: selectedTheme });
      }
      useEffect(() => {
        return () => {
          controllerCleanups.get(wrapper)?.();
          controllerCleanups.delete(wrapper);
          appliedThemeGlobals.delete(wrapper);
          selectedAccentGlobals.delete(wrapper);
          wrapper
            .querySelectorAll('.oj-story-demo')
            .forEach((element) => element.ojStoryCleanup?.());
        };
      }, [wrapper]);
      return wrapper;
    },
  ],
};
