import { describe, expect, it } from 'bun:test';
import { act, render } from '@testing-library/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useEditor, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { HostBridge } from '../HostBridge';
import { useHostBridge } from './useHostBridge';

const noop = () => undefined;

/** Stands in for the collab session: it hands over a Y.Doc as soon as it starts. */
function startCollabSession(onDoc: (doc: object | null) => void): () => void {
  onDoc({});
  return () => onDoc(null);
}

/**
 * Mirrors how collaboration starts in TipTapEditor: the collab flag rebuilds the
 * editor, and the session supplies the Y.Doc in the same commit, which rebuilds it again.
 */
function Harness({
  collaborationEnabled,
  onEditor,
}: {
  collaborationEnabled: boolean;
  onEditor: (editor: Editor | null) => void;
}) {
  const [ydoc, setYdoc] = useState<object | null>(null);
  useEffect(() => {
    if (!collaborationEnabled) return;
    return startCollabSession(setYdoc);
  }, [collaborationEnabled]);

  // Collaboration swaps undo/redo for Yjs history, like TipTapEditor's extension list.
  const extensions = useMemo(
    () => [StarterKit.configure(collaborationEnabled || ydoc ? { undoRedo: false } : {}), HostBridge],
    [collaborationEnabled, ydoc],
  );
  const editor = useEditor({ extensions }, [extensions]);
  const embedEditorRef = useRef<Editor | null>(null);

  useEffect(() => {
    onEditor(editor);
  }, [editor, onEditor]);

  useHostBridge({
    editor,
    runAiTool: null,
    setMediaPickerFilter: noop,
    setMediaPickerOpen: noop,
    setEmbedDialogOpen: noop,
    embedEditorRef,
    openImageUpload: null,
  });
  return null;
}

describe('useHostBridge', () => {
  it('binds the live editor when collaboration rebuilds it twice in a row', () => {
    let current: Editor | null = null;
    const onEditor = (editor: Editor | null) => {
      current = editor;
    };
    const { rerender, unmount } = render(
      <Harness collaborationEnabled={false} onEditor={onEditor} />,
    );

    act(() => {
      rerender(<Harness collaborationEnabled onEditor={onEditor} />);
    });

    const live = current as Editor | null;
    expect(live).not.toBeNull();
    expect(live?.isDestroyed).toBe(false);
    expect(live?.storage.hostBridge.requestMedia).toBeTypeOf('function');
    unmount();
  });
});
