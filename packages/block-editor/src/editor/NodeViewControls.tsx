import type { ReactNode } from 'react';
import type { Editor } from '@tiptap/react';
import { isNodeViewEditable } from '../lib/nodeViewGuards';

/**
 * Disables every form control in a node view while the editor is read-only.
 * A `display: contents` fieldset, so it adds no box; links and TipTap-editable
 * regions (`NodeViewContent`) are not form controls and are left alone.
 */
export function NodeViewControls({ editor, children }: { editor: Editor | null | undefined; children: ReactNode }) {
  return (
    <fieldset disabled={!isNodeViewEditable(editor)} className="contents">
      {children}
    </fieldset>
  );
}
