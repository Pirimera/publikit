/**
 * Core types for the shared block editor
 */

import type { Editor } from '@tiptap/react';
import type * as Y from 'yjs';
import type { EditorAwarenessBridge } from './editor-services';
import type { LocalizedName } from '../lib/localizedName';

// Re-export config provider types
export * from './config-provider';

// Entity adapter types (new adapter-based architecture)
export * from './entity-adapter';

// Extension flags for controlling editor features
export * from './feature-flags';

export type ContentStatus = 'draft' | 'review' | 'approved' | 'published' | 'archived';
export type CollaborationMode = 'locked' | 'collaborative';

export interface EditorEntity {
  id: string;
  title: string;
  content: string;
  status: ContentStatus;
  autoSave: boolean;
  lockedBy?: string;
  /** Resolve with `useResolvedEntityNames` before rendering. */
  lockedByName?: LocalizedName;
  lockedAt?: string;
  scheduledAt?: string;
  publishedAt?: string;
  /** Collaboration mode: 'locked' (default) or 'collaborative' */
  collaborationMode?: CollaborationMode;
  /** Author/creator of the content */
  authorId?: string;
  authorName?: LocalizedName;
  /** Channel this content belongs to */
  channelId?: string;
  channelName?: LocalizedName;
  channelIcon?: string;
  channelColor?: string;
  /** Created timestamp */
  createdAt?: string;
  /** Updated timestamp (display only) */
  updatedAt?: string;
  /** Body concurrency token; see `EntityDocument.version`. */
  version?: string;
  /** `schemaVersion` the body was stored with; pack migrations run from it. */
  storedSchemaVersion?: number;
  /** Workflow stage info (from workflow_assignments) */
  workflowStageId?: string;
  workflowStageName?: LocalizedName;
  workflowStageColor?: string;
}

export interface Collaborator {
  id: string;
  profileId: string;
  name: string;
  avatarUrl?: string;
  cursorColor: string;
}

export interface TipTapEditorProps {
  content: string;
  onChange: (content: string) => void;
  onJsonChange?: (json: Record<string, unknown>) => void;
  placeholder?: string;
  className?: string;
  /** Make editor read-only (for locked content) */
  readOnly?: boolean;
  /** Enable collaborative editing mode */
  collaborationEnabled?: boolean;
  /** Callback when editor is ready */
  onEditorReady?: (editor: Editor) => void;
  /** Invalid TipTap JSON — host should suppress autosave / collab writes */
  onContentError?: (error: Error) => void;
}

export interface CollaborativeTipTapEditorProps {
  /** Enable collaborative editing mode */
  collaborationEnabled?: boolean;
  /** Yjs document for syncing */
  ydoc?: Y.Doc | null;
  /** Awareness bridge backing remote carets */
  provider?: EditorAwarenessBridge | null;
  /** Only the electing peer may seed the shared fragment from stored content */
  canSeedCollaborativeContent?: boolean;
  /** Current user info for cursor display */
  currentUser?: {
    name: string;
    color: string;
  };
}
