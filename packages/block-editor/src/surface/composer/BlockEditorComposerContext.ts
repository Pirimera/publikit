import { createContext, useContext, type RefObject } from 'react';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import type { Editor } from '@tiptap/react';
import type { BlockEditorAiTextActionMode } from '../../ai/aiTextActions';
import type { TextMark } from '../../editor/extensions/TextMarks';
import type { OutlineHeading } from '../../lib/documentOutline';
import type { useBlockEditorSession } from '../../session';
import type { EditorAwarenessBridge } from '../../types/editor-services';
import type { ContentStatus } from '../../types';
import type { BlockEditorSidebarTab } from '../parts/BlockEditorSidebar';

export interface BlockEditorComposerValue {
  title: string;
  content: string;
  editorJson: Record<string, unknown> | null;
  contentPlainText: string;
  setTitle: (value: string) => void;
  setContent: (value: string) => void;
  onJsonChange: (json: Record<string, unknown>) => void;

  isReadOnly: boolean;
  isLockedByOther: boolean;
  contentError: boolean;
  canUndo: boolean;
  canRedo: boolean;
  stats: { words: number; characters: number; paragraphs: number };
  /** Headings of the live document, for a table of contents. */
  outline: readonly OutlineHeading[];
  goToHeading: (pos: number) => void;
  /** Live editor and its current document; null until the editor is ready. */
  editor: Editor | null;
  editorDoc: ProseMirrorNode | null;

  titleInputRef: RefObject<HTMLTextAreaElement | null>;
  /** Places shown in the title, as offsets in its text. */
  titleMarks: readonly TextMark[];
  setTitleMarks: (marks: readonly TextMark[]) => void;
  /** Select a part of the title. */
  revealTitleRange: (start: number, end: number) => void;
  /** Replace a part of the title as typing would (native undo). False when it was not possible. */
  replaceTitleText: (start: number, end: number, text: string) => boolean;

  /** Tab chosen by the user or by `openSidebarTab`; null shows the sidebar's default. */
  sidebarTab: BlockEditorSidebarTab | null;
  openSidebarTab: (tab: BlockEditorSidebarTab) => void;
  /** Opens the in-document find bar (also Mod-F in the editor). */
  openFind: () => void;
  /** False until the editor is ready (and when it has no markdown serializer). */
  canExportMarkdown: boolean;
  copyMarkdown: () => void;
  downloadMarkdown: () => void;
  undo: () => void;
  redo: () => void;
  onEditorReady: (editor: Editor) => void;
  onContentError: () => void;

  collaborationEnabled: boolean;
  ydoc: ReturnType<typeof useBlockEditorSession>['ydoc'];
  provider: EditorAwarenessBridge | null;
  canSeedCollaborativeContent: boolean;
  currentUser: { name: string; color: string };

  enablePublishingActions: boolean;
  onStatusChange: ((status: ContentStatus) => void) | undefined;
  onPublish: (() => void) | undefined;
  onSchedule: ((date: Date) => void) | undefined;
  onToggleCollaboration: (() => void) | undefined;

  openPreview: () => void;
  copyLink: () => void;
  copyId: () => void;
  print: () => void;
  toggleAutoSave: () => void;
  runAiTextAction: (mode: BlockEditorAiTextActionMode, targetLocale?: string) => void;
  runAiSummarize: () => void;
}

export const BlockEditorComposerContext = createContext<BlockEditorComposerValue | null>(null);

export function useBlockEditorComposer(): BlockEditorComposerValue {
  const ctx = useContext(BlockEditorComposerContext);
  if (!ctx) {
    throw new Error('useBlockEditorComposer must be used within BlockEditorComposer');
  }
  return ctx;
}
