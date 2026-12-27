/**
 * Entity Adapter Types
 *
 * Defines the contract for adapting any entity type to the generic editor.
 * Implement this interface to enable the block editor for new entity types.
 */

import type { LocalizedName } from '../lib/localizedName';

// ============================================================================
// Entity Document (Generic Editor Data Structure)
// ============================================================================

/**
 * Status types that can be applied to any entity
 */
export type EntityStatus = 'draft' | 'review' | 'approved' | 'published' | 'archived' | string;

/**
 * Collaboration mode for entity editing
 */
export type EntityCollaborationMode = 'locked' | 'collaborative';

/**
 * Generic document interface for the editor
 * All entity types must map to/from this structure
 */
export interface EntityDocument {
  /** Unique entity ID */
  id: string;

  /**
   * Title as the editor shows and edits it. The adapter maps it to and from its
   * stored shape (e.g. picks a locale on read, wraps it on write).
   */
  title: string;

  /** Rich text content as TipTap JSON */
  content: Record<string, unknown>;

  /** Entity status */
  status?: EntityStatus;

  /** Collaboration mode: 'locked' (default) or 'collaborative' */
  collaborationMode?: EntityCollaborationMode;

  /** User ID who currently has the lock */
  lockedBy?: string;

  /** Display name of user who has the lock (locale maps resolve at render) */
  lockedByName?: LocalizedName;

  /** When the lock was acquired */
  lockedAt?: string;

  /** Creation timestamp */
  createdAt?: string;

  /** Last update timestamp (display only; any row write moves it). */
  updatedAt?: string;

  /**
   * Body concurrency token (opaque): changes only when title or body are written.
   * Body saves send it back as `expectedVersion` and get PT409 when it is stale.
   */
  version?: string;

  /** Author/creator user ID */
  authorId?: string;

  /** Author display name (locale maps resolve at render) */
  authorName?: LocalizedName;

  /**
   * Entity-specific metadata
   * Used to store fields that don't map to core EntityDocument properties.
   * Block-editor persistence also writes:
   * - `schemaVersion` (number)
   * - `enabledNodeTypes` (string[])
   */
  metadata?: Record<string, unknown>;
}

// ============================================================================
// Entity Adapter Interface
// ============================================================================

/**
 * Adapter interface - implement this for each entity type
 *
 * The adapter bridges the gap between entity-specific data structures
 * and the generic editor document format.
 *
 * @template TEntity - The entity type this adapter handles
 */
export interface EntityAdapter<TEntity = unknown> {
  /**
   * Unique identifier for this entity type
   * Used for routing, feature flags, and storage keys
   * Examples: 'article', 'page', 'note'
   */
  entityType: string;

  /**
   * Human-readable name for this entity type (for UI display)
   */
  entityLabel?: string;

  /**
   * Convert entity to generic editor document
   * @param entity - The entity from database/API
   * @returns EntityDocument for the editor
   */
  toDocument(entity: TEntity): EntityDocument;

  /**
   * Convert editor document changes back to entity update format
   * @param doc - Partial document with changes
   * @returns Partial entity for database update
   */
  fromDocument(doc: Partial<EntityDocument>): Partial<TEntity>;

  /**
   * Fetch entity by ID
   * @param id - Entity ID
   * @param workspaceId - Workspace context
   * @returns Entity or null if not found
   */
  fetch(id: string, workspaceId: string): Promise<TEntity | null>;

  /**
   * Create new entity
   * @param workspaceId - Workspace to create in
   * @param data - Initial entity data
   * @returns New entity ID
   */
  create(workspaceId: string, data: Partial<TEntity>): Promise<string>;

  /**
   * Update existing entity
   * @param id - Entity ID
   * @param data - Partial entity with updates
   * @param options.expectedVersion - Body version the write expects; only title/body
   *   writes check it (PT409 when stale). Field-only writes (channel, schedule) omit it.
   * @returns The body `version` after the write, and `updatedAt` for display
   */
  update(
    id: string,
    data: Partial<TEntity>,
    options?: { expectedVersion?: string },
  ): Promise<{ version?: string; updatedAt?: string } | void>;

  /**
   * Delete entity
   * @param id - Entity ID
   */
  delete(id: string): Promise<void>;

  // ===== Optional Methods =====

  /**
   * Acquire advisory editing lock
   * @param id - Entity ID
   * @returns Whether lock was acquired
   */
  lock?(id: string): Promise<boolean>;

  /**
   * Release advisory editing lock
   * @param id - Entity ID
   */
  unlock?(id: string): Promise<void>;

  /**
   * Publish entity (make publicly visible). Does not touch the body version; the
   * session queues it behind autosave so the published body includes pending edits.
   * @param id - Entity ID
   */
  publish?(id: string): Promise<{ publishedAt?: string } | void>;

  /**
   * Private Realtime Broadcast config for view-mode live updates.
   * Topics must be authorized via realtime.messages RLS (not postgres_changes).
   */
  getViewUpdateBroadcast?(
    id: string,
    workspaceId: string,
  ): { topic: string; event: string } | undefined;

  /**
   * Entity type of the collaboration room (`EditorCollaborationBackend` scope).
   * Host-required — no shared default.
   */
  collaborationEntityType: string;

  /**
   * Persist collaboration mode (`locked` | `collaborative`) for this entity.
   */
  setCollaborationMode(
    id: string,
    mode: EntityCollaborationMode,
  ): Promise<void>;
}
