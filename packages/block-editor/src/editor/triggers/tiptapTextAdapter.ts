import type { Editor } from '@tiptap/core';
import { isChangeOrigin } from '@tiptap/extension-collaboration';
import type { Transaction } from '@tiptap/pm/state';
import { ReplaceStep } from '@tiptap/pm/transform';
import type { EditorChange, TextEditorAdapter, TextRange, TokenInsert } from '@publikit/ui';

/** Inline atoms (mentions, hard breaks) read as one object-replacement character, as the menu expects. */
const ATOM_TEXT = '\uFFFC';

export interface TiptapTextAdapterOptions {
  /** Inserts a token (e.g. a mention node) over `range`; without it the menu inserts plain text. */
  insertToken?: (editor: Editor, range: { from: number; to: number }, token: TokenInsert) => void;
}

function isUserTransaction(transaction: Transaction): boolean {
  return !isChangeOrigin(transaction) && transaction.getMeta('preventUpdate') !== true;
}

function changesFromTransaction(transaction: Transaction): EditorChange[] {
  if (!transaction.docChanged) {
    return transaction.selectionSet ? [{ type: 'selection' }] : [];
  }
  const user = isUserTransaction(transaction);
  return transaction.steps.flatMap((step): EditorChange[] => {
    if (!(step instanceof ReplaceStep)) return [];
    const { content } = step.slice;
    return [
      {
        type: 'input',
        inserted: content.textBetween(0, content.size, '\n', ATOM_TEXT),
        range: { start: step.from, end: step.to },
        user,
      },
    ];
  });
}

/**
 * A ui-sdk trigger-menu adapter over a Tiptap editor. Text offsets are ProseMirror
 * positions: inside one textblock every character and inline atom spans one position.
 */
export function createTiptapTextAdapter(
  editor: Editor,
  options: TiptapTextAdapterOptions = {},
): TextEditorAdapter {
  const { insertToken } = options;
  const view = () => (editor.isDestroyed ? null : editor.view);

  return {
    get element() {
      return view()?.dom ?? undefined;
    },
    textBefore(length) {
      const { $head } = editor.state.selection;
      if (!$head.parent.isTextblock) return null;
      const blockStart = $head.start();
      const start = Math.max(blockStart, $head.pos - length);
      const text = editor.state.doc.textBetween(start, $head.pos, '\n', ATOM_TEXT);
      // The block's opening token sits one position before its text: report it as a line break,
      // so `start` / `line` / `word` boundaries see the block start.
      if (start === blockStart && text.length < length) {
        return { text: `\n${text}`, offset: start - 1 };
      }
      return { text, offset: start };
    },
    selection() {
      if (!view()?.hasFocus()) return null;
      const { from, to } = editor.state.selection;
      return { start: from, end: to };
    },
    rectAt(offset) {
      const current = view();
      if (!current) return null;
      const position = Math.min(Math.max(offset, 0), editor.state.doc.content.size);
      try {
        const coords = current.coordsAtPos(position);
        return {
          x: coords.left,
          y: coords.top,
          width: Math.max(1, coords.right - coords.left),
          height: coords.bottom - coords.top,
        };
      } catch {
        return null;
      }
    },
    replace(range: TextRange, content) {
      const target = { from: range.start, to: range.end };
      if (typeof content !== 'string') {
        if (insertToken) {
          insertToken(editor, target, content);
          return;
        }
        content = content.label;
      }
      const { tr } = editor.state;
      tr.insertText(content, target.from, target.to);
      editor.view.dispatch(tr.scrollIntoView());
    },
    subscribe(listener) {
      const onTransaction = ({ transaction }: { transaction: Transaction }) => {
        for (const change of changesFromTransaction(transaction)) listener(change);
      };
      const dom = view()?.dom;
      const onCompositionStart = () => listener({ type: 'compositionstart' });
      const onCompositionEnd = () => listener({ type: 'compositionend' });
      editor.on('transaction', onTransaction);
      dom?.addEventListener('compositionstart', onCompositionStart);
      dom?.addEventListener('compositionend', onCompositionEnd);
      return () => {
        editor.off('transaction', onTransaction);
        dom?.removeEventListener('compositionstart', onCompositionStart);
        dom?.removeEventListener('compositionend', onCompositionEnd);
      };
    },
    composing() {
      return view()?.composing ?? false;
    },
    tokens: Boolean(insertToken),
  };
}
