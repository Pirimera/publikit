import type { Editor } from '@tiptap/core';

/**
 * Notion-like “Insert block”: open the slash-command menu for the hovered block.
 * Empty text blocks get `/` in place; otherwise a new paragraph is inserted after
 * the block and `/` is typed there so the slash menu (`SlashMenu`) opens.
 */
export function openInsertBlockMenu(
  editor: Editor,
  nodePos: number | null | undefined,
): boolean {
  if (nodePos == null || nodePos < 0 || editor.isDestroyed) {
    return false;
  }

  const node = editor.state.doc.nodeAt(nodePos);
  if (!node) {
    return false;
  }

  if (node.isTextblock && node.content.size === 0) {
    return editor
      .chain()
      .focus()
      .setTextSelection(nodePos + 1)
      .insertContent('/')
      .run();
  }

  const after = nodePos + node.nodeSize;
  return editor
    .chain()
    .focus()
    .insertContentAt(after, { type: 'paragraph' })
    .setTextSelection(after + 1)
    .insertContent('/')
    .run();
}
