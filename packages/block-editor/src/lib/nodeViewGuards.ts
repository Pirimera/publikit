import type { Editor } from '@tiptap/react';
import type { SyntheticEvent } from 'react';

/** True when the hosting TipTap editor allows edits. */
export function isNodeViewEditable(editor: Editor | null | undefined): boolean {
  return Boolean(editor?.isEditable);
}

/** Stop atom form controls from leaking pointer/key events into ProseMirror. */
export function stopNodeViewInputPropagation(event: SyntheticEvent): void {
  event.stopPropagation();
}
