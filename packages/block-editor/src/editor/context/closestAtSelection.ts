import type { Editor } from '@tiptap/core';

/** The DOM element of the innermost ancestor at the selection matching `selector`. */
export function closestAtSelection(editor: Editor, selector: string): Element | null {
  const { node } = editor.view.domAtPos(editor.state.selection.from);
  const element = node instanceof Element ? node : node.parentElement;
  return element?.closest(selector) ?? null;
}
