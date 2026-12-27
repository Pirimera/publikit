import type { Editor } from '@tiptap/react';
import { replaceTextPreservingMarks } from '../../lib/replaceTextPreservingMarks';

export interface BlockEditorAiHandle {
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  getActionText: () => string;
  replaceActionText: (text: string) => void;
  insertAfterActionText: (text: string) => void;
  hasTextTarget: () => boolean;
}

function resolveActionRange(editor: Editor): { from: number; to: number } | null {
  const { from, to, empty } = editor.state.selection;

  if (!empty && from !== to) {
    return { from, to };
  }

  const $pos = editor.state.doc.resolve(from);
  for (let depth = $pos.depth; depth > 0; depth -= 1) {
    const node = $pos.node(depth);
    if (node.isTextblock) {
      const blockFrom = $pos.start(depth);
      const blockTo = $pos.end(depth);
      if (blockFrom < blockTo) {
        return { from: blockFrom, to: blockTo };
      }
    }
  }

  return null;
}

export function createBlockEditorAiHandle(editor: Editor): BlockEditorAiHandle {
  let lastRange: { from: number; to: number } | null = null;

  const syncRange = (): { from: number; to: number } | null => {
    lastRange = resolveActionRange(editor);
    return lastRange;
  };

  return {
    undo: () => {
      editor.commands.undo();
    },
    redo: () => {
      editor.commands.redo();
    },
    canUndo: editor.can().undo(),
    canRedo: editor.can().redo(),
    hasTextTarget: () => {
      const range = syncRange();
      if (!range) {
        return false;
      }
      return editor.state.doc.textBetween(range.from, range.to, '\n\n').trim().length > 0;
    },
    getActionText: () => {
      const range = syncRange();
      if (!range) {
        return '';
      }
      return editor.state.doc.textBetween(range.from, range.to, '\n\n').trim();
    },
    replaceActionText: (text: string) => {
      const range = lastRange ?? syncRange();
      if (!range) {
        return;
      }
      replaceTextPreservingMarks(editor, range.from, range.to, text);
      lastRange = null;
    },
    insertAfterActionText: (text: string) => {
      const range = lastRange ?? syncRange();
      if (!range) {
        return;
      }
      editor.chain().focus().insertContentAt(range.to, `\n\n${text}`).run();
      lastRange = null;
    },
  };
}
