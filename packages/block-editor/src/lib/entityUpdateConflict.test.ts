import { describe, expect, it } from 'bun:test';
import { EntityUpdateConflictError, isEntityUpdateConflict } from './entityUpdateConflict';

describe('isEntityUpdateConflict', () => {
  it('detects the PT409 stale-token error from PostgREST', () => {
    expect(
      isEntityUpdateConflict({ code: 'PT409', message: 'document_update_conflict' }),
    ).toBe(true);
  });

  it('detects the typed error', () => {
    expect(isEntityUpdateConflict(new EntityUpdateConflictError())).toBe(true);
  });

  it('does not treat a real serialization failure as a document conflict', () => {
    expect(
      isEntityUpdateConflict({
        code: '40001',
        message: 'could not serialize access due to concurrent update',
      }),
    ).toBe(false);
  });

  it('ignores unrelated errors', () => {
    expect(isEntityUpdateConflict(new Error('offline'))).toBe(false);
    expect(isEntityUpdateConflict(null)).toBe(false);
  });
});
