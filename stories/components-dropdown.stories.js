import { expect, userEvent, within, waitFor } from 'storybook/test';
import { story, icon } from './helpers.js';

export default { title: 'Components/Dropdown' };
export const Actions = story(
  `<div class="oj-dropdown" data-oj-dropdown><button class="oj-button oj-button-secondary" data-oj-dropdown-trigger>Actions ${icon('chevron-down')}</button><div class="oj-menu" data-oj-dropdown-menu role="menu" hidden><button class="oj-menu-item" role="menuitem" data-oj-value="export">${icon('download')} Export selected</button><button class="oj-menu-item" role="menuitem" data-oj-value="duplicate">${icon('copy')} Duplicate preset</button><button class="oj-menu-item" role="menuitem" disabled>Move to archive</button><hr class="oj-menu-divider" /><button class="oj-menu-item oj-menu-item-danger" role="menuitem" data-oj-value="remove">${icon('trash')} Remove</button></div></div>`,
  'Open with click, Enter, Space or ArrowDown. Use Arrow keys, Home/End, Escape and outside click; disabled actions are skipped.',
);

Actions.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await waitFor(() =>
    expect(canvas.getByRole('button', { name: 'Actions' })).toHaveAttribute(
      'aria-haspopup',
      'menu',
    ),
  );
  const trigger = canvas.getByRole('button', { name: 'Actions' });
  await userEvent.click(trigger);
  await expect(canvas.getByRole('menu')).toBeVisible();
  await userEvent.keyboard('{End}');
  await expect(canvas.getByRole('menuitem', { name: 'Remove' })).toHaveFocus();
  await userEvent.keyboard('{Escape}');
  await expect(trigger).toHaveFocus();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
};

export const LongList = story(
  `<div style="padding-block-start: 12rem; min-block-size: 32rem">
    <div class="oj-dropdown" data-oj-dropdown>
      <button class="oj-button oj-button-secondary" type="button" data-oj-dropdown-trigger>Source: All ${icon('chevron-down')}</button>
      <div class="oj-menu" data-oj-dropdown-menu role="menu" aria-label="Example sources" hidden>
        ${Array.from(
          { length: 50 },
          (_, index) =>
            `<button class="oj-menu-item" type="button" role="menuitem" data-oj-value="source-${index + 1}">Source: ${String(index + 1).padStart(2, '0')}</button>`,
        ).join('')}
      </div>
    </div>
    <p class="oj-helper" role="status" data-oj-example-selection>No source selected.</p>
  </div>`,
  '50 example sources with a trigger below the top edge. Scroll or drag the scrollbar to Source: 50, release it, then resize or scroll the page. The final row must stay reachable. Home/End and Escape retain normal menu behavior.',
  (root) => {
    const dropdown = root.querySelector('[data-oj-dropdown]');
    const feedback = root.querySelector('[data-oj-example-selection]');
    const select = ({ detail }) => {
      feedback.textContent = `Selected ${detail.item.textContent}.`;
    };
    dropdown.addEventListener('oj:select', select);
    return () => dropdown.removeEventListener('oj:select', select);
  },
);

LongList.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const trigger = canvas.getByRole('button', { name: 'Source: All' });
  await waitFor(() => expect(trigger).toHaveAttribute('aria-haspopup', 'menu'));
  await userEvent.click(trigger);
  await userEvent.keyboard('{End}');
  await expect(
    canvas.getByRole('menuitem', { name: 'Source: 50' }),
  ).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  await expect(canvas.getByRole('status')).toHaveTextContent(
    'Selected Source: 50.',
  );
  await expect(trigger).toHaveFocus();
};
