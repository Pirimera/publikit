import type { Editor } from '@tiptap/core';

/**
 * `useEditor` rebuilds the editor inside its own effect when its deps change. Effects
 * that run later in the same commit still hold the editor from that render, which may
 * already be destroyed (its storage and commands are gone). Skip it: the rebuild
 * re-renders with the new editor and those effects run again for it.
 */
export function isLiveEditor(editor: Editor | null | undefined): editor is Editor {
  return editor != null && !editor.isDestroyed;
}
