/**
 * Non-collaborative external prop → editor sync (recovery / refetch).
 */

import { useEffect, type MutableRefObject } from 'react';
import { isLiveEditor } from '../liveEditor';
import type { Editor } from '@tiptap/react';
import { parseTipTapDocumentJson } from '../../lib/contentSchema';

function parseContent(content: string | undefined): Record<string, unknown> | undefined {
  if (!content) return undefined;
  const parsed = parseTipTapDocumentJson(content);
  if (parsed.ok === false) return undefined;
  return parsed.doc;
}

export function useExternalContentSync(options: {
  editor: Editor | null;
  content: string;
  collaborationEnabled: boolean;
  writeBarrierRef: MutableRefObject<boolean>;
  isInternalChangeRef: MutableRefObject<boolean>;
  lastExternalContentRef: MutableRefObject<string | undefined>;
  activateWriteBarrier: (error: Error) => void;
  onJsonChangeRef: MutableRefObject<((json: Record<string, unknown>) => void) | undefined>;
}) {
  const {
    editor,
    content,
    collaborationEnabled,
    writeBarrierRef,
    isInternalChangeRef,
    lastExternalContentRef,
    activateWriteBarrier,
    onJsonChangeRef,
  } = options;

  useEffect(() => {
    if (!isLiveEditor(editor) || collaborationEnabled || writeBarrierRef.current) return;

    if (isInternalChangeRef.current) {
      isInternalChangeRef.current = false;
      lastExternalContentRef.current = content;
      return;
    }

    if (content !== lastExternalContentRef.current) {
      lastExternalContentRef.current = content;
      const parsedContent = parseContent(content);
      if (parsedContent === undefined && content?.trim()) {
        activateWriteBarrier(new Error('Invalid TipTap document JSON'));
        editor.setEditable(false, false);
        return;
      }
      try {
        editor.commands.setContent(parsedContent ?? '', { emitUpdate: false });
        if (parsedContent) {
          onJsonChangeRef.current?.(parsedContent);
        }
      } catch (error) {
        activateWriteBarrier(
          error instanceof Error ? error : new Error('Invalid TipTap document JSON'),
        );
        editor.setEditable(false, false);
      }
    }
  }, [
    activateWriteBarrier,
    collaborationEnabled,
    content,
    editor,
    isInternalChangeRef,
    lastExternalContentRef,
    onJsonChangeRef,
    writeBarrierRef,
  ]);
}
