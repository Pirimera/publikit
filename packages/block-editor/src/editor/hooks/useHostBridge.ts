/**
 * Bind React host dialogs / extension-contributed AI tools onto HostBridge.
 */

import { useEffect, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import type { Editor } from '@tiptap/react';
import { bindHostBridge, type HostMediaFilter } from '../HostBridge';
import { isLiveEditor } from '../liveEditor';

export function useHostBridge(options: {
  editor: Editor | null;
  runAiTool: (<TResult>(tool: string, input: unknown) => Promise<TResult>) | null;
  setMediaPickerFilter: Dispatch<SetStateAction<HostMediaFilter>>;
  setMediaPickerOpen: Dispatch<SetStateAction<boolean>>;
  setEmbedDialogOpen: Dispatch<SetStateAction<boolean>>;
  embedEditorRef: MutableRefObject<Editor | null>;
  /** Opens the image file chooser; null when the host cannot store uploads. */
  openImageUpload: (() => void) | null;
}) {
  const {
    editor,
    runAiTool,
    setMediaPickerFilter,
    setMediaPickerOpen,
    setEmbedDialogOpen,
    embedEditorRef,
    openImageUpload,
  } = options;

  useEffect(() => {
    if (!isLiveEditor(editor)) return;
    return bindHostBridge(editor, {
      requestMedia: (filter) => {
        setMediaPickerFilter(filter || 'all');
        setMediaPickerOpen(true);
      },
      requestEmbed: () => {
        embedEditorRef.current = editor;
        setEmbedDialogOpen(true);
      },
      runAiTool,
      requestImageUpload: openImageUpload,
    });
  }, [
    editor,
    embedEditorRef,
    openImageUpload,
    runAiTool,
    setEmbedDialogOpen,
    setMediaPickerFilter,
    setMediaPickerOpen,
  ]);
}
