import { parseTipTapDocumentJson } from './contentSchema';

const RECOVERY_STORAGE_KEY = 'block-editor-recovery';

/** Drop recovery copies older than this. */
export const RECOVERY_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Cap payload size so localStorage cannot grow unbounded. */
export const RECOVERY_MAX_CONTENT_BYTES = 1_500_000;

/**
 * Recovery data structure for crash recovery
 */
export interface RecoveryData {
  entityId: string;
  title: string;
  content: string;
  lastLocalEdit: string;
  contentHash: string;
  /** Body version observed when the recovery copy was written (optional). */
  serverVersion?: string;
}

/** Outcome of `saveRecoveryData`; `failed` carries the storage error. */
export type RecoverySaveResult =
  | { status: 'saved' }
  | { status: 'too_large' }
  | { status: 'invalid' }
  | { status: 'failed'; error: unknown };

/**
 * Generate a simple hash for content comparison
 */
function generateHash(content: string): string {
  let hash = 0;
  for (let i = 0; i < content.length; i++) {
    const char = content.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return hash.toString(16);
}

function utf8ByteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

/** Recovery belongs to one document, workspace and signed-in editor. */
export function recoveryId(type: string, workspace: string | undefined, user: string | undefined, id: string) {
  return JSON.stringify([type, workspace, user, id]);
}

function storageKey(entityId: string): string {
  return `${RECOVERY_STORAGE_KEY}-${entityId}`;
}

function isExpired(lastLocalEdit: string): boolean {
  const ts = Date.parse(lastLocalEdit);
  if (Number.isNaN(ts)) return true;
  return Date.now() - ts > RECOVERY_TTL_MS;
}

function isValidRecoveryPayload(data: RecoveryData): boolean {
  if (!data.entityId || typeof data.content !== 'string' || typeof data.title !== 'string') {
    return false;
  }
  if (utf8ByteLength(data.content) > RECOVERY_MAX_CONTENT_BYTES) return false;
  if (isExpired(data.lastLocalEdit)) return false;
  // Reject HTML / non-document blobs so recovery cannot reintroduce wipe paths.
  return parseTipTapDocumentJson(data.content).ok;
}

/**
 * Save recovery data for crash recovery
 * @param entityId - Entity ID
 */
export function saveRecoveryData(
  entityId: string,
  title: string,
  content: string,
  serverVersion?: string,
): RecoverySaveResult {
  if (utf8ByteLength(content) > RECOVERY_MAX_CONTENT_BYTES) return { status: 'too_large' };
  if (!parseTipTapDocumentJson(content).ok) return { status: 'invalid' };
  const recoveryData: RecoveryData = {
    entityId,
    title,
    content,
    lastLocalEdit: new Date().toISOString(),
    contentHash: generateHash(content),
    ...(serverVersion ? { serverVersion } : {}),
  };
  try {
    localStorage.setItem(storageKey(entityId), JSON.stringify(recoveryData));
    return { status: 'saved' };
  } catch (error) {
    return { status: 'failed', error };
  }
}

/**
 * Load recovery data for a specific entity. Unreadable, expired or corrupt
 * copies are dropped and read as "no recovery".
 * @param entityId - Entity ID
 */
export function loadRecoveryData(entityId: string): RecoveryData | null {
  let parsed: RecoveryData;
  try {
    const saved = localStorage.getItem(storageKey(entityId));
    if (!saved) return null;
    parsed = JSON.parse(saved) as RecoveryData;
  } catch {
    clearRecoveryData(entityId);
    return null;
  }
  if (!parsed || parsed.entityId !== entityId || !isValidRecoveryPayload(parsed)) {
    clearRecoveryData(entityId);
    return null;
  }
  return parsed;
}

/**
 * Clear recovery data for a specific entity
 * @param entityId - Entity ID
 */
export function clearRecoveryData(entityId: string): void {
  try {
    localStorage.removeItem(storageKey(entityId));
  } catch {
    // Storage unavailable (private mode / disabled): there is nothing to clear.
  }
}

/**
 * Check if recovery data exists and differs from saved content.
 * When the server's body version differs from the one the recovery copy saw, the
 * body was saved since and the server wins: recovery is discarded. (The body
 * version, not `updated_at`: locks and field writes move that without a body save.)
 */
export function hasUnsavedChanges(
  entityId: string,
  savedContent: string,
  serverVersion?: string,
  savedTitle?: string,
): boolean {
  const recovery = loadRecoveryData(entityId);
  if (!recovery) return false;

  if (serverVersion && recovery.serverVersion && serverVersion !== recovery.serverVersion) {
    clearRecoveryData(entityId);
    return false;
  }

  return recovery.content !== savedContent || (savedTitle !== undefined && recovery.title !== savedTitle);
}
