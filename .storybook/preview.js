import 'oj-designsystem/styles.css';
import { applyTheme, initOJ, initTheme } from 'oj-designsystem';
import { useEffect, useGlobals, useMemo } from 'storybook/preview-api';
import './preview.css';

const accents = {
  green: '#22c55e',
  purple: '#7d34c5',
  blue: '#3b82f6',
  orange: '#f97316',
  red: '#ef4444',
};

const controllerCleanups = new WeakMap();
const appliedThemeGlobals = new WeakMap();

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
        items: [
          { value: 'green', title: 'BulkPixel Green' },
          { value: 'purple', title: 'OJ Purple' },
          { value: 'blue', title: 'Blue' },
          { value: 'orange', title: 'Orange' },
          { value: 'red', title: 'Red' },
        ],
      },
    },
  },
  initialGlobals: { accent: 'green', theme: 'dark' },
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
      wrapper.style.setProperty(
        '--oj-accent',
        accents[globals.accent] || accents.green,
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
          if (event.target !== wrapper || event.detail.source !== 'toggle')
            return;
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
          wrapper
            .querySelectorAll('.oj-story-demo')
            .forEach((element) => element.ojStoryCleanup?.());
        };
      }, [wrapper]);
      return wrapper;
    },
  ],
};
