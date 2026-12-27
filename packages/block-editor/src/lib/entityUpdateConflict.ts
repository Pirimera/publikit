/** Thrown when an adapter update is rejected for a stale `updated_at`. */
export class EntityUpdateConflictError extends Error {
  readonly code = 'document_update_conflict' as const;

  constructor(message = 'Document was modified elsewhere') {
    super(message);
    this.name = 'EntityUpdateConflictError';
  }
}

export function isEntityUpdateConflict(error: unknown): error is EntityUpdateConflictError {
  if (error instanceof EntityUpdateConflictError) return true;
  if (!error || typeof error !== 'object') return false;
  const maybe = error as { code?: string; message?: string };
  return (
    maybe.message === 'document_update_conflict' ||
    (typeof maybe.message === 'string' && maybe.message.includes('document_update_conflict'))
  );
}

/** True when Postgres `lock_timeout` fired (or gateway phrasing of the same). */
export function isEntityUpdateLockBusy(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const maybe = error as { code?: string; message?: string };
  if (maybe.code === '55P03') return true;
  const message = typeof maybe.message === 'string' ? maybe.message.toLowerCase() : '';
  return (
    message.includes('lock timeout') ||
    message.includes('canceling statement due to lock timeout')
  );
}
