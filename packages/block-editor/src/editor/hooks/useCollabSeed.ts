/**
 * Late authority seed: apply stored TipTap JSON into an empty shared fragment once.
 */

import { useEffect, type MutableRefObject } from 'react';
import { isLiveEditor } from '../liveEditor';
import type { Editor } from '@tiptap/react';
import type * as Y from 'yjs';
import {
  contentYjsBinding,
  markTipTapFragmentSeeded,
} from '../../lib/collaboration/contentCollab';
import { parseTipTapDocumentJson } from '../../lib/contentSchema';

function parseContent(content: string | undefined): Record<string, unknown> | undefined {
  if (!content) return undefined;
  const parsed = parseTipTapDocumentJson(content);
  if (parsed.ok === false) return undefined;
  return parsed.doc;
}

export function useCollabSeed(options: {
  editor: Editor | null;
  collaborationEnabled: boolean;
  canSeedCollaborativeContent: boolean;
  ydoc: Y.Doc | null | undefined;
  content: string;
  activateWriteBarrier: (error: Error) => void;
  onJsonChangeRef: MutableRefObject<((json: Record<string, unknown>) => void) | undefined>;
}) {
  const {
    editor,
    collaborationEnabled,
    canSeedCollaborativeContent,
    ydoc,
    content,
    activateWriteBarrier,
    onJsonChangeRef,
  } = options;

  useEffect(() => {
    if (!isLiveEditor(editor) || !collaborationEnabled || !canSeedCollaborativeContent || !ydoc) return;
    if (contentYjsBinding.isSeeded(ydoc)) return;
    const parsed = parseContent(content);
    if (!parsed) {
      if (content?.trim()) {
        activateWriteBarrier(new Error('Invalid TipTap document JSON'));
        editor.setEditable(false, false);
      }
      return;
    }
    try {
      editor.commands.setContent(parsed, { emitUpdate: false });
      markTipTapFragmentSeeded(ydoc);
      onJsonChangeRef.current?.(parsed);
    } catch (error) {
      activateWriteBarrier(
        error instanceof Error ? error : new Error('Invalid TipTap document JSON'),
      );
      editor.setEditable(false, false);
    }
  }, [
    activateWriteBarrier,
    canSeedCollaborativeContent,
    collaborationEnabled,
    content,
    editor,
    onJsonChangeRef,
    ydoc,
  ]);
}
