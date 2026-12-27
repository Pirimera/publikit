/**
 * Configuration Provider Types
 *
 * These types define the contract for external dependencies that can be
 * injected into the block editor host, making it framework-agnostic.
 */

import type { ComponentType } from 'react';

type ContentStatus = 'draft' | 'review' | 'approved' | 'published' | 'archived';

// ============================================================================
// Navigation Types
// ============================================================================

export interface EditorNavigationConfig {
  /**
   * Id of the entity the route opens (none: new / auto-create)
   */
  entityId?: string;

  /**
   * Navigate to a new path or go back/forward in history
   * @param pathOrDelta - Either a path string or a number (-1 to go back, 1 to go forward)
   * @param options - Navigation options (only used when pathOrDelta is a string)
   */
  navigate: (pathOrDelta: string | number, options?: { replace?: boolean }) => void;

  /**
   * Base path for the editor routes (e.g., '/content/editor').
   * Host-required — no shared product default.
   */
  basePath: string;

  /**
   * Where to navigate when the last open document is closed.
   * Host-required — no shared product default.
   */
  closeFallbackPath: string;

  /**
   * When true and the route has no entity id, BlockEditor creates one.
   * Journal sets this; Docs omits (always opens with a page id).
   */
  autoCreate?: boolean;

  /**
   * Resolve a logical editor path to a shareable/public path (e.g. staff-prefixed).
   * Used for copy-link; when omitted the logical path is used as-is.
   */
  resolvePublicPath?: (logicalPath: string) => string;
}

// ============================================================================
// User/Auth Types
// ============================================================================

export interface EditorUser {
  id: string;
  email?: string;
  name?: string;
  avatar?: string;
}

export interface EditorAuthConfig {
  /**
   * Current authenticated user
   */
  user: EditorUser | null;

  /**
   * Whether the user is currently loading
   */
  isLoading?: boolean;

  /**
   * Profile id for activity ownership checks (may differ from auth user id).
   */
  profileId?: string;
}

// ============================================================================
// Workspace Types
// ============================================================================

export interface EditorWorkspace {
  id: string;
  name?: string;
  slug?: string;
}

/** Mention candidate for `@` in documents and activity comments (host-mapped from workspace members). */
export interface EditorMentionMember {
  id: string;
  name: string;
  avatarUrl?: string | null;
}

export interface EditorWorkspaceConfig {
  /**
   * Current active workspace
   */
  currentWorkspace: EditorWorkspace | null;

  /**
   * Workspace members for document and activity @mentions (host-injected).
   */
  mentionMembers?: EditorMentionMember[];
}

// ============================================================================
// Optional Components (for optional integrations)
// ============================================================================

export interface MediaAsset {
  id: string;
  file_name?: string;
  type?: string;
  mime_type?: string;
  url?: string;
  storage_path?: string | null;
  external_url?: string | null;
  /** Poster / preview image for video and audio assets, when the host has one. */
  thumbnailUrl?: string | null;
  /**
   * Host-stored image (see `services.assets`): inserted as a stored image
   * that keeps this id instead of a URL.
   */
  attachmentId?: string;
}

export interface MediaPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
  filterType?: 'all' | 'image' | 'video' | 'audio' | 'document';
  onSelect: (asset: MediaAsset) => void;
  title?: string;
  selectLabel?: string;
}

export interface WorkflowStatusProps {
  subjectType: string;
  subjectId: string;
  currentStageId?: string;
  currentStageName?: string;
  currentStageColor?: string;
}

export interface AssigneeSelectProps {
  entityId: string;
}

/**
 * Outcome of a session write outside the body (channel, schedule, publish). These
 * never touch the body version, so they cannot conflict with an editor's saves.
 */
export type MetadataWriteStatus = 'saved' | 'failed';

export interface ChannelSelectorProps {
  currentChannelId?: string;
  currentChannelName?: string;
  /**
   * Set or clear (null) the channel through the editor session, which queues the
   * write behind autosave. The selector never writes the row itself (that would
   * race the body autosave).
   */
  assignChannel: (channelId: string | null) => Promise<MetadataWriteStatus>;
}

export interface HeaderStatusProps {
  entityId: string;
}

export interface SidebarPropertiesProps {
  entityId: string;
}

export interface ProofreadPanelProps {
  entityId: string;
}

export interface EditorOptionalComponents {
  /**
   * Media picker dialog component
   */
  MediaPicker?: ComponentType<MediaPickerProps>;

  /**
   * Host-owned status chrome (e.g. Docs published version). When set, replaces
   * the default PublishingStatusBadge / workflow slot in the editor header.
   */
  HeaderStatus?: ComponentType<HeaderStatusProps>;

  /**
   * Workflow status display component
   */
  WorkflowStatus?: ComponentType<WorkflowStatusProps>;

  /**
   * Assignee selector in the header (gated by `enableAssignees`)
   */
  AssigneeSelect?: ComponentType<AssigneeSelectProps>;

  /**
   * Channel selector for assigning content to a channel
   */
  ChannelSelector?: ComponentType<ChannelSelectorProps>;

  /**
   * Host-owned property cards in the sidebar Properties tab, below the channel
   * (e.g. content categories). The host saves them itself. Omitted hides them.
   */
  SidebarProperties?: ComponentType<SidebarPropertiesProps>;

  /**
   * Trigger that hands a metadata image off to an external design surface and
   * applies whatever comes back. Omitted when the host has no such surface, in
   * which case the editor falls back to the plain URL field.
   */
  CoverDesigner?: ComponentType<CoverDesignerProps>;

  /**
   * Publishing workflow picker (Journal). Docs omits this.
   */
  PublishingWorkflow?: ComponentType<PublishingWorkflowSlotProps>;

  /**
   * Compact status badge when workflow chrome is unavailable.
   */
  PublishingStatusBadge?: ComponentType<PublishingStatusBadgeProps>;

  /**
   * Preview dialog. The host decides which templates it offers.
   */
  PreviewPanel?: ComponentType<PreviewPanelProps>;

  /**
   * Collections side panel (Journal). Docs omits this.
   */
  CollectionsPanel?: ComponentType;

  /**
   * Activity / comments side panel. Hosts inject; omitted hides the Activity tab.
   */
  ActivityPanel?: ComponentType<ActivityPanelProps>;

  /**
   * Host-owned proofread panel: a sidebar tab and a header action that opens it. It
   * reads and marks the text through `useBlockEditorComposer`. Omitted hides both.
   */
  ProofreadPanel?: ComponentType<ProofreadPanelProps>;
}

/** Minimal entity shape for the injected activity panel (matches EditorEntity). */
export interface ActivityPanelProps {
  entity: {
    id: string;
    title: string;
    content: string;
    status: ContentStatus;
    autoSave: boolean;
    createdAt?: string;
    updatedAt?: string;
    publishedAt?: string;
    authorName?: string;
    lockedByName?: string;
    channelId?: string;
    channelName?: string;
  };
}

export interface CoverDesignedAsset {
  url: string;
}

export interface CoverDesignerProps {
  /** Metadata field the returned asset belongs to, e.g. `ogImage`. */
  field: string;
  /** Accessible name for the icon-only trigger. */
  label: string;
  onAsset: (asset: CoverDesignedAsset) => void;
}

export interface PreviewPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  content: string;
  editorJson: Record<string, unknown> | null;
}

export interface PublishingWorkflowSlotProps {
  status: ContentStatus;
  scheduledAt?: string;
  onStatusChange: (status: ContentStatus) => void;
  onSchedule?: (date: Date) => void;
  onPublish?: () => void;
  isLoading?: boolean;
  disabled?: boolean;
}

export interface PublishingStatusBadgeProps {
  status: ContentStatus;
  scheduledAt?: string;
  onClick?: () => void;
}
