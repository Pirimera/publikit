/**
 * Draft + TipTap + AI action context for one session. Renders no chrome —
 * hosts compose BlockEditor* parts as children.
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import type { Editor } from '@tiptap/react';
import { toast } from '@publikit/ui/toast';
import { useBlockEditorAi } from '../../ai/BlockEditorAiContext';
import type { BlockEditorAiTextActionMode } from '../../ai/aiTextActions';
import { createBlockEditorAiHandle, type BlockEditorAiHandle } from '../../ai/lib/editorAiHandle';
import {
  useEditorNavigation,
  useEditorOptionalComponents,
} from '../../host/BlockEditorRootContext';
import { useEditorI18n } from '../../i18n/useEditorI18n';
import { getDocumentMarkdown, markdownFileName } from '../../lib/documentMarkdown';
import { getDocumentOutline, type OutlineHeading } from '../../lib/documentOutline';
import { extractPlainTextFromEditorJson } from '../../lib/extractEditorPlainText';
import type { TextMark } from '../../editor/extensions/TextMarks';
import { useBlockEditorSession } from '../../session';
import type { BlockEditorSidebarTab } from '../parts/BlockEditorSidebar';
import {
  BlockEditorComposerContext,
  type BlockEditorComposerValue,
} from './BlockEditorComposerContext';

export interface BlockEditorComposerProps {
  children: ReactNode;
  /** When false, publishing workflow / collab-toggle chrome actions are omitted. */
  enablePublishingActions?: boolean;
}

export function BlockEditorComposer({
  children,
  enablePublishingActions = true,
}: BlockEditorComposerProps) {
  const session = useBlockEditorSession();
  const entity = session.entity;
  const { t } = useEditorI18n();
  const { PreviewPanel } = useEditorOptionalComponents();
  const { basePath, resolvePublicPath } = useEditorNavigation();
  const {
    fetchTextAction,
    fetchSummarize,
    openTextPreview,
    isPending: isAiPending,
    aiTextEnabled,
    setCollaborationActive,
  } = useBlockEditorAi();

  // Draft fields read straight from the session working copy — `updateEntity` keeps it current.
  const title = entity?.title ?? '';
  const content = entity?.content ?? '';
  const [editorJson, setEditorJson] = useState<Record<string, unknown> | null>(null);
  const [contentError, setContentError] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [sidebarTab, openSidebarTab] = useState<BlockEditorSidebarTab | null>(null);
  const [titleMarks, setTitleMarks] = useState<readonly TextMark[]>([]);
  const titleInputRef = useRef<HTMLTextAreaElement | null>(null);

  const isLockedByOther = Boolean(
    entity &&
      (!session.canEdit ||
        !!(entity.lockedBy && !session.hasLock && entity.lockedBy !== session.userId)),
  );
  const isReadOnly = contentError || (!session.isCollaborating && isLockedByOther);

  useEffect(() => {
    setCollaborationActive(session.isCollaborating && session.collaborationConnected);
  }, [session.collaborationConnected, session.isCollaborating, setCollaborationActive]);

  const [tiptapEditor, setTiptapEditor] = useState<Editor | null>(null);
  const [aiHandle, setAiHandle] = useState<BlockEditorAiHandle | null>(null);

  // Read on mount as well as on every transaction: content loaded before the editor was
  // handed over (no transaction after it) still counts. `editor.state` changes per transaction.
  const subscribeEditor = useCallback(
    (onChange: () => void) => {
      if (!tiptapEditor) return () => undefined;
      tiptapEditor.on('transaction', onChange);
      return () => {
        tiptapEditor.off('transaction', onChange);
      };
    },
    [tiptapEditor],
  );
  const editorState = useSyncExternalStore(subscribeEditor, () =>
    tiptapEditor && !tiptapEditor.isDestroyed ? tiptapEditor.state : null,
    () => null,
  );
  const historyState = useMemo(() => {
    const ed = tiptapEditor;
    if (!ed || !editorState || ed.isDestroyed || !ed.view) {
      return { canUndo: false, canRedo: false, words: 0, characters: 0, paragraphs: 0 };
    }
    let paragraphs = 0;
    editorState.doc.descendants((node) => {
      if (node.type.name === 'paragraph' && node.content.size > 0) {
        paragraphs += 1;
      }
    });
    return {
      canUndo: ed.can().undo(),
      canRedo: ed.can().redo(),
      words: ed.storage.characterCount?.words() ?? 0,
      characters: ed.storage.characterCount?.characters() ?? 0,
      paragraphs,
    };
  }, [tiptapEditor, editorState]);

  const outline = useMemo<readonly OutlineHeading[]>(
    () => (editorState ? getDocumentOutline(editorState.doc) : []),
    [editorState],
  );

  const setTitle = useCallback(
    (value: string) => {
      session.updateEntity({ title: value });
    },
    [session],
  );

  const setContent = useCallback(
    (value: string) => {
      session.updateEntity({ content: value });
    },
    [session],
  );

  const onJsonChange = useCallback((json: Record<string, unknown>) => {
    setEditorJson(json);
  }, []);

  const onEditorReady = useCallback((editor: Editor) => {
    setAiHandle(createBlockEditorAiHandle(editor));
    setTiptapEditor(editor);
  }, []);

  const onContentError = useCallback(() => setContentError(true), []);

  const undo = useCallback(() => aiHandle?.undo(), [aiHandle]);
  const redo = useCallback(() => aiHandle?.redo(), [aiHandle]);

  const runAiTextAction = useCallback(
    async (mode: BlockEditorAiTextActionMode, targetLocale?: string) => {
      if (isReadOnly || !aiTextEnabled || isAiPending) return;
      const handle = aiHandle;
      if (!handle) return;
      const sourceText = handle.getActionText();
      const result = await fetchTextAction(mode, sourceText, { targetLocale });
      if (!result) return;
      openTextPreview({
        mode,
        original: sourceText,
        proposed: result.output,
        durationMs: result.durationMs,
        inferenceMs: result.inferenceMs,
        source: result.source,
        onAccept: () => handle.replaceActionText(result.output),
      });
    },
    [aiHandle, aiTextEnabled, fetchTextAction, isAiPending, isReadOnly, openTextPreview],
  );

  const runAiSummarize = useCallback(async () => {
    if (isReadOnly || !aiTextEnabled || isAiPending) return;
    const handle = aiHandle;
    if (!handle) return;
    const sourceText = handle.getActionText();
    const summary = await fetchSummarize(sourceText);
    if (!summary) return;
    openTextPreview({
      mode: 'summarize',
      original: sourceText,
      proposed: summary.output,
      durationMs: summary.durationMs,
      inferenceMs: summary.inferenceMs,
      source: summary.source,
      onAccept: () => handle.insertAfterActionText(summary.output),
    });
  }, [aiHandle, aiTextEnabled, fetchSummarize, isAiPending, isReadOnly, openTextPreview]);

  const contentPlainText = useMemo(
    () =>
      extractPlainTextFromEditorJson(editorJson) ||
      content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
    [content, editorJson],
  );

  const copyLink = useCallback(() => {
    if (!entity) return;
    const id = entity.id;
    const logicalPath = `${basePath.replace(/\/$/, '')}/${id}`;
    const publicPath = resolvePublicPath?.(logicalPath) ?? logicalPath;
    void navigator.clipboard.writeText(`${window.location.origin}${publicPath}`);
    toast.success(t('chrome.linkCopied'));
  }, [basePath, entity, resolvePublicPath, t]);

  const copyId = useCallback(() => {
    if (!entity) return;
    void navigator.clipboard.writeText(entity.id);
    toast.success(t('chrome.idCopied'));
  }, [entity, t]);

  const print = useCallback(() => window.print(), []);

  const goToHeading = useCallback(
    (pos: number) => {
      const ed = tiptapEditor;
      if (!ed || ed.isDestroyed) return;
      const dom = ed.view.nodeDOM(pos);
      ed.chain().setTextSelection(pos + 1).focus(undefined, { scrollIntoView: false }).run();
      if (dom instanceof HTMLElement) dom.scrollIntoView({ block: 'start', behavior: 'smooth' });
    },
    [tiptapEditor],
  );

  const revealTitleRange = useCallback((start: number, end: number) => {
    const input = titleInputRef.current;
    if (!input) return;
    input.focus();
    input.setSelectionRange(start, end);
    input.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
  }, []);

  const replaceTitleText = useCallback(
    (start: number, end: number, text: string) => {
      const input = titleInputRef.current;
      if (!input || isReadOnly) return false;
      input.focus();
      input.setSelectionRange(start, end);
      // The only way to edit a text field that keeps the browser's own undo history.
      return document.execCommand('insertText', false, text);
    },
    [isReadOnly],
  );

  const openFind = useCallback(() => {
    tiptapEditor?.commands.openSearch();
  }, [tiptapEditor]);

  const canExportMarkdown = Boolean(tiptapEditor?.markdown);

  const copyMarkdown = useCallback(() => {
    const markdown = tiptapEditor ? getDocumentMarkdown(tiptapEditor, title) : null;
    if (markdown === null) return;
    void navigator.clipboard.writeText(markdown).then(
      () => toast.success(t('chrome.markdownCopied')),
      () => toast.error(t('chrome.copyFailed')),
    );
  }, [t, tiptapEditor, title]);

  const downloadMarkdown = useCallback(() => {
    const markdown = tiptapEditor ? getDocumentMarkdown(tiptapEditor, title) : null;
    if (markdown === null) return;
    const url = URL.createObjectURL(new Blob([markdown], { type: 'text/markdown;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = markdownFileName(title, t('chrome.untitled'));
    link.click();
    // Revoking in the same task can cancel the download before the browser reads the blob.
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  }, [t, tiptapEditor, title]);

  const toggleAutoSave = useCallback(() => {
    if (!entity) return;
    session.updateEntity({ autoSave: !entity.autoSave });
  }, [entity, session]);

  const value = useMemo<BlockEditorComposerValue>(() => {
    const canUndo = historyState.canUndo;
    const canRedo = historyState.canRedo;
    return {
      title,
      content,
      editorJson,
      contentPlainText,
      setTitle,
      setContent,
      onJsonChange,
      isReadOnly,
      isLockedByOther,
      contentError,
      canUndo,
      canRedo,
      stats: {
        words: historyState.words,
        characters: historyState.characters,
        paragraphs: historyState.paragraphs,
      },
      outline,
      goToHeading,
      editor: tiptapEditor,
      editorDoc: editorState?.doc ?? null,
      titleInputRef,
      titleMarks,
      setTitleMarks,
      revealTitleRange,
      replaceTitleText,
      sidebarTab,
      openSidebarTab,
      openFind,
      canExportMarkdown,
      copyMarkdown,
      downloadMarkdown,
      undo,
      redo,
      onEditorReady,
      onContentError,
      collaborationEnabled:
        session.isCollaborating && session.collaborationConnected && !contentError,
      ydoc: session.ydoc,
      provider: session.provider,
      canSeedCollaborativeContent: session.canSeedCollaborativeContent && !contentError,
      currentUser: session.currentUser,
      enablePublishingActions,
      onStatusChange: enablePublishingActions
        ? (status) => session.changeStatus(status)
        : undefined,
      onPublish: enablePublishingActions ? () => void session.publishEntity() : undefined,
      onSchedule: enablePublishingActions
        ? (date) => void session.schedulePublish(date)
        : undefined,
      onToggleCollaboration: enablePublishingActions
        ? () => void session.toggleCollaborationMode()
        : undefined,
      openPreview: () => setPreviewOpen(true),
      copyLink,
      copyId,
      print,
      toggleAutoSave,
      runAiTextAction: (mode, targetLocale) => void runAiTextAction(mode, targetLocale),
      runAiSummarize: () => void runAiSummarize(),
    };
  }, [
    canExportMarkdown,
    content,
    contentError,
    copyMarkdown,
    downloadMarkdown,
    editorState?.doc,
    goToHeading,
    openFind,
    outline,
    replaceTitleText,
    revealTitleRange,
    sidebarTab,
    tiptapEditor,
    titleMarks,
    contentPlainText,
    copyId,
    copyLink,
    editorJson,
    enablePublishingActions,
    historyState.canRedo,
    historyState.canUndo,
    historyState.characters,
    historyState.paragraphs,
    historyState.words,
    isLockedByOther,
    isReadOnly,
    onContentError,
    onEditorReady,
    onJsonChange,
    print,
    runAiSummarize,
    runAiTextAction,
    session,
    setContent,
    setTitle,
    title,
    toggleAutoSave,
    undo,
    redo,
  ]);

  if (!entity) return null;

  return (
    <BlockEditorComposerContext.Provider value={value}>
      {children}
      {PreviewPanel ? (
        <PreviewPanel
          open={previewOpen}
          onOpenChange={setPreviewOpen}
          title={title}
          content={content}
          editorJson={editorJson}
        />
      ) : null}
    </BlockEditorComposerContext.Provider>
  );
}
