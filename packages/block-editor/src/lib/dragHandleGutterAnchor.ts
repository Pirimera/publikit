import type { Editor } from '@tiptap/core';

/** The part of Floating UI's virtual element the drag handle reads. */
export interface DragHandleAnchor {
  getBoundingClientRect(): DOMRect;
}

/**
 * Floating UI reference that keeps the drag handle in the editor’s inline-start gutter
 * (ProseMirror `padding-inline-start`) while following the hovered block’s vertical box.
 * Nested blocks (list items, quotes) must not pull the handle inward with indent.
 *
 * Floating UI works in physical coordinates, so the anchor is the content column's
 * left edge in LTR and its right edge in RTL; pair it with `dragHandlePlacement(dir)`.
 */
export function createDragHandleGutterVirtualElement(
  editor: Editor,
  nodePos: number | null | undefined,
  dir: string = 'ltr',
): DragHandleAnchor | null {
  if (nodePos == null || nodePos < 0 || editor.isDestroyed) {
    return null;
  }

  return {
    getBoundingClientRect() {
      const nodeDom = editor.view.nodeDOM(nodePos);
      if (!(nodeDom instanceof Element)) {
        return new DOMRect();
      }

      const nodeRect = nodeDom.getBoundingClientRect();
      const editorDom = editor.view.dom;
      const editorRect = editorDom.getBoundingClientRect();
      const style = getComputedStyle(editorDom);
      const x =
        dir === 'rtl'
          ? editorRect.right - (Number.parseFloat(style.paddingRight) || 0)
          : editorRect.left + (Number.parseFloat(style.paddingLeft) || 0);

      return new DOMRect(x, nodeRect.top, 0, nodeRect.height);
    },
  };
}

/** Physical Floating UI placement for the gutter rail: outside the content column's start edge. */
export function dragHandlePlacement(dir: string): 'left-start' | 'right-start' {
  return dir === 'rtl' ? 'right-start' : 'left-start';
}
