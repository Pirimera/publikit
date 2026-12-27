import type { Editor } from '@tiptap/core';
import type { EditorState } from '@tiptap/pm/state';
import { NodeSelection, TextSelection } from '@tiptap/pm/state';

/** List rows move among their siblings; any other selection moves its top-level block. */
const MOVABLE_ITEM_TYPES = new Set(['listItem', 'taskItem']);

export type BlockMoveDirection = 'up' | 'down';

/** Start position of the block the selection sits in (innermost list item, else top-level block). */
export function blockPositionAtSelection(state: EditorState): number | null {
  const { $from } = state.selection;
  if (state.selection instanceof NodeSelection && $from.depth === 0) return $from.pos;
  for (let depth = $from.depth; depth > 0; depth -= 1) {
    if (MOVABLE_ITEM_TYPES.has($from.node(depth).type.name)) return $from.before(depth);
  }
  return $from.depth > 0 ? $from.before(1) : null;
}

/** Swap the block at `pos` with its previous or next sibling, keeping the caret inside it. */
export function moveBlock(editor: Editor, pos: number, direction: BlockMoveDirection): boolean {
  const { state } = editor;
  const node = state.doc.nodeAt(pos);
  if (!node) return false;
  const $pos = state.doc.resolve(pos);
  const index = $pos.index();
  const parent = $pos.parent;
  const sibling = direction === 'up' ? parent.maybeChild(index - 1) : parent.maybeChild(index + 1);
  if (!sibling) return false;

  const end = pos + node.nodeSize;
  const target = direction === 'up' ? pos - sibling.nodeSize : pos + sibling.nodeSize;
  const { selection } = state;
  const selectionInside = selection.from >= pos && selection.to <= end;

  const tr = state.tr.delete(pos, end).insert(target, node);
  if (selectionInside) {
    const offset = target - pos;
    tr.setSelection(
      selection instanceof NodeSelection
        ? NodeSelection.create(tr.doc, selection.from + offset)
        : TextSelection.create(tr.doc, selection.anchor + offset, selection.head + offset),
    );
  }
  editor.view.dispatch(tr.scrollIntoView());
  return true;
}

/** Insert a copy of the block at `pos` right after it and put the caret in the copy. */
export function duplicateBlock(editor: Editor, pos: number): boolean {
  const { state } = editor;
  const node = state.doc.nodeAt(pos);
  if (!node) return false;
  const after = pos + node.nodeSize;
  const tr = state.tr.insert(after, node);
  tr.setSelection(TextSelection.near(tr.doc.resolve(after + 1)));
  editor.view.dispatch(tr.scrollIntoView());
  return true;
}

export function deleteBlock(editor: Editor, pos: number): boolean {
  const node = editor.state.doc.nodeAt(pos);
  if (!node) return false;
  return editor.chain().focus().deleteRange({ from: pos, to: pos + node.nodeSize }).run();
}

/**
 * Put the selection at the start of the block at `pos`, so selection-based commands target it.
 * Focus stays where it is (an open menu keeps it).
 */
export function selectBlock(editor: Editor, pos: number): boolean {
  const node = editor.state.doc.nodeAt(pos);
  if (!node) return false;
  const { doc } = editor.state;
  const selection = node.isAtom ? NodeSelection.create(doc, pos) : TextSelection.near(doc.resolve(pos + 1));
  editor.view.dispatch(editor.state.tr.setSelection(selection));
  return true;
}
