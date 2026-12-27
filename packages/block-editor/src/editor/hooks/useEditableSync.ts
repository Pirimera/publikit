/**
 * Keeps TipTap editability in step with read-only state, the write barrier and
 * content errors.
 *
 * `setEditable` emits an `update` by default, which the persistence layer treats
 * as an edit: opening a document (read-only → editable once the lock is held)
 * would save an unchanged body and bump its version. Editability never changes
 * the document, so no update is emitted.
 */

import { useEffect } from 'react';
import type { Editor } from '@tiptap/core';
import { isLiveEditor } from '../liveEditor';

export function useEditableSync(
  editor: Editor | null,
  readOnly: boolean,
  writeBarrierRef: React.MutableRefObject<boolean>,
  contentError: unknown,
) {
  useEffect(() => {
    if (!isLiveEditor(editor)) return;
    editor.setEditable(!readOnly && !writeBarrierRef.current && !contentError, false);
  }, [editor, readOnly, writeBarrierRef, contentError]);
}
