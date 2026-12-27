import { Extension } from '@tiptap/core';
import { blockPositionAtSelection, moveBlock, type BlockMoveDirection } from '../../lib/blockOperations';

function moveAtSelection(editor: Parameters<typeof moveBlock>[0], direction: BlockMoveDirection) {
  const pos = blockPositionAtSelection(editor.state);
  return pos == null ? false : moveBlock(editor, pos, direction);
}

/** Mod-Shift-↑/↓ moves the current block (or list item) past its neighbour. */
export const BlockKeyboard = Extension.create({
  name: 'blockKeyboard',

  addKeyboardShortcuts() {
    return {
      'Mod-Shift-ArrowUp': ({ editor }) => moveAtSelection(editor, 'up'),
      'Mod-Shift-ArrowDown': ({ editor }) => moveAtSelection(editor, 'down'),
    };
  },
});
