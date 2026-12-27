/**
 * Pure mappers between adapter documents and the editor view model.
 */

import {
  buildContentMetadata,
  CURRENT_SCHEMA_VERSION,
  migrateCoreContent,
  migratePackContent,
  parseTipTapDocumentJson,
  resolveSchemaVersion,
  type DocumentUpdateResult,
} from '../lib/contentSchema';
import { mapStatus } from '../lib/entityStatus';
import type { EditorEntity, EntityDocument } from '../types';
import type { LocalizedName } from '../lib/localizedName';
import type { EditorPackBinding } from '../editor/buildEditorExtensions';

function serializeBody(content: Record<string, unknown>): string {
  // Propagate a serialization failure to the query instead of opening an empty document.
  return JSON.stringify(content);
}

/** Core migrations only; the session applies pack migrations (`applyPackMigrations`). */
export function documentToEditorEntity(doc: EntityDocument): EditorEntity {
  const schemaVersion = resolveSchemaVersion(doc.metadata);
  const migrated = doc.content
    ? migrateCoreContent(doc.content, schemaVersion)
    : { type: 'doc', content: [{ type: 'paragraph' }] };

  return {
    storedSchemaVersion: schemaVersion,
    id: doc.id,
    // Empty stays empty; the title field shows its translated placeholder.
    title: doc.title,
    content: serializeBody(migrated),
    status: mapStatus(doc.status),
    autoSave: true,
    lockedBy: doc.lockedBy,
    lockedByName: doc.lockedByName,
    lockedAt: doc.lockedAt,
    scheduledAt: doc.metadata?.scheduledAt as string | undefined,
    publishedAt: doc.metadata?.publishedAt as string | undefined,
    collaborationMode: doc.collaborationMode || 'locked',
    authorId: (doc.authorId || doc.metadata?.authorId) as string | undefined,
    authorName: (doc.authorName || doc.metadata?.authorName) as LocalizedName | undefined,
    channelId: doc.metadata?.channelId as string | undefined,
    channelName: doc.metadata?.channelName as LocalizedName | undefined,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    version: doc.version,
    workflowStageId: doc.metadata?.workflowStageId as string | undefined,
    workflowStageName: doc.metadata?.workflowStageName as LocalizedName | undefined,
    workflowStageColor: doc.metadata?.workflowStageColor as string | undefined,
  };
}

/**
 * Run the packs' migrations over a server entity whose body predates them.
 * Returns the same object when nothing applies, so query `select` stays stable.
 */
export function applyPackMigrations(
  entity: EditorEntity,
  packs: readonly EditorPackBinding[],
): EditorEntity {
  const fromVersion = entity.storedSchemaVersion ?? CURRENT_SCHEMA_VERSION;
  const pending = packs.some(({ pack }) =>
    pack.migrations?.some((migration) => migration.toVersion > fromVersion),
  );
  if (!pending) return entity;
  const parsed = parseTipTapDocumentJson(entity.content);
  if (!parsed.ok) return entity;
  return {
    ...entity,
    content: serializeBody(migratePackContent(parsed.doc, fromVersion, packs)),
  };
}

/**
 * Take the fields only the server writes (side writes, peers) while keeping the
 * locally edited title/body. In collaborative mode the body version is adopted
 * too: Yjs already merged every peer's body edits, so the newest server version
 * is the one the next body save must expect.
 */
export function mergeServerOwnedFields(
  working: EditorEntity,
  server: EditorEntity,
  { adoptVersion }: { adoptVersion: boolean },
): EditorEntity {
  return {
    ...working,
    status: server.status,
    publishedAt: server.publishedAt,
    scheduledAt: server.scheduledAt,
    channelId: server.channelId,
    channelName: server.channelName,
    collaborationMode: server.collaborationMode,
    lockedBy: server.lockedBy,
    lockedByName: server.lockedByName,
    lockedAt: server.lockedAt,
    updatedAt: server.updatedAt,
    workflowStageId: server.workflowStageId,
    workflowStageName: server.workflowStageName,
    workflowStageColor: server.workflowStageColor,
    ...(adoptVersion ? { version: server.version } : {}),
  };
}

export function editorEntityToDocumentUpdate(
  entity: EditorEntity,
  packs: readonly EditorPackBinding[],
  existingMetadata?: Record<string, unknown>,
): DocumentUpdateResult {
  if ((entity.storedSchemaVersion ?? 0) > CURRENT_SCHEMA_VERSION ||
      resolveSchemaVersion(existingMetadata) > CURRENT_SCHEMA_VERSION) {
    return { ok: false, error: 'write_barrier' };
  }
  const parsed = parseTipTapDocumentJson(entity.content);
  if (parsed.ok === false) {
    return { ok: false, error: parsed.error };
  }

  // Channel and schedule are written only by the session's own writes; re-sending
  // cached values here would revert a change made since the last fetch (by this
  // editor or, in collaborative mode, a peer).
  const {
    channelId: _channelId,
    scheduledAt: _scheduledAt,
    ...existing
  } = existingMetadata ?? {};

  return {
    ok: true,
    title: entity.title,
    content: parsed.doc,
    metadata: buildContentMetadata({ packs, existing }),
  };
}
