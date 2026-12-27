/**
 * Debounced TipTap → host persist (string + JSON). Remote CRDT updates use JSON-only.
 */

import { createContext, useCallback, useContext, useLayoutEffect, useRef } from 'react';
import type { Editor } from '@tiptap/react';

export const PendingEditorContent = createContext<((flush: () => void) => () => void) | null>(null);

const PERSIST_DEBOUNCE_MS = 500;

export function useEditorPersistence(options: {
  onChange: (content: string) => void;
  onJsonChange?: (json: Record<string, unknown>) => void;
  writeBarrierRef: React.MutableRefObject<boolean>;
  isInternalChangeRef: React.MutableRefObject<boolean>;
}) {
  const { onChange, onJsonChange, writeBarrierRef, isInternalChangeRef } = options;
  const registerFlush = useContext(PendingEditorContent);
  const localChange = useRef(false);
  const persistTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingEditorRef = useRef<Editor | null>(null);
  const onChangeRef = useRef(onChange);
  const onJsonChangeRef = useRef(onJsonChange);

  useLayoutEffect(() => {
    onChangeRef.current = onChange;
    onJsonChangeRef.current = onJsonChange;
  }, [onChange, onJsonChange]);

  const flushPersist = useCallback(
    (editorInstance: Editor) => {
      if (writeBarrierRef.current) return;
      const json = editorInstance.getJSON() as Record<string, unknown>;
      isInternalChangeRef.current = true;
      onChangeRef.current(JSON.stringify(json));
      onJsonChangeRef.current?.(json);
    },
    [isInternalChangeRef, writeBarrierRef],
  );

  const flush = useCallback(() => {
    if (persistTimerRef.current !== null) clearTimeout(persistTimerRef.current);
    persistTimerRef.current = null;
    const editor = pendingEditorRef.current;
    const local = localChange.current;
    pendingEditorRef.current = null;
    localChange.current = false;
    if (!editor || writeBarrierRef.current) return;
    if (local) flushPersist(editor);
    else onJsonChangeRef.current?.(editor.getJSON() as Record<string, unknown>);
  }, [flushPersist, writeBarrierRef]);

  const schedule = useCallback((editor: Editor, local: boolean) => {
    pendingEditorRef.current = editor;
    // A remote transaction can follow a local edit during the debounce.
    localChange.current ||= local;
    if (persistTimerRef.current !== null) clearTimeout(persistTimerRef.current);
    persistTimerRef.current = setTimeout(flush, PERSIST_DEBOUNCE_MS);
  }, [flush]);

  useLayoutEffect(() => {
    const unregister = registerFlush?.(flush);
    const onVisibility = () => {
      if (document.hidden) flush();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      unregister?.();
      flush();
    };
  }, [flush, registerFlush]);

  return {
    schedulePersist: (editor: Editor) => schedule(editor, true),
    scheduleJsonOnly: (editor: Editor) => schedule(editor, false),
    onJsonChangeRef,
  };
}
