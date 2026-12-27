import { afterEach, describe, expect, it } from 'bun:test';
import {
  clearRecoveryData,
  hasUnsavedChanges,
  loadRecoveryData,
  RECOVERY_MAX_CONTENT_BYTES,
  recoveryId,
  saveRecoveryData,
} from './storage';

const ENTITY_ID = 'recovery-entity';

afterEach(() => {
  clearRecoveryData(ENTITY_ID);
});

describe('recovery storage hardening', () => {
  it('detects a title-only edit and isolates recovery by type, workspace and user', () => {
    const key = recoveryId('page', 'w', 'alice', ENTITY_ID);
    const content = JSON.stringify({ type: 'doc', content: [] });
    saveRecoveryData(key, 'New title', content, '1');
    expect(hasUnsavedChanges(key, content, '1', 'Old title')).toBe(true);
    expect(hasUnsavedChanges(key, content, '1', 'New title')).toBe(false);
    expect(loadRecoveryData(recoveryId('post', 'w', 'alice', ENTITY_ID))).toBeNull();
    expect(loadRecoveryData(recoveryId('page', 'w2', 'alice', ENTITY_ID))).toBeNull();
    expect(loadRecoveryData(recoveryId('page', 'w', 'bob', ENTITY_ID))).toBeNull();
    clearRecoveryData(key);
  });

  it('rejects null and misplaced local copies', () => {
    const key = 'block-editor-recovery-' + ENTITY_ID;
    localStorage.setItem(key, 'null');
    expect(loadRecoveryData(ENTITY_ID)).toBeNull();
    saveRecoveryData(ENTITY_ID, 'Draft', '{"type":"doc","content":[]}');
    const draft = loadRecoveryData(ENTITY_ID);
    localStorage.setItem(key, JSON.stringify({ ...draft, entityId: 'other' }));
    expect(loadRecoveryData(ENTITY_ID)).toBeNull();
  });

  it('rejects HTML payloads', () => {
    expect(saveRecoveryData(ENTITY_ID, 'Title', '<p>not tip tap</p>')).toEqual({ status: 'invalid' });
    expect(loadRecoveryData(ENTITY_ID)).toBeNull();
  });

  it('accepts TipTap JSON and reports unsaved changes', () => {
    const content = JSON.stringify({
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'draft' }] }],
    });
    saveRecoveryData(ENTITY_ID, 'Title', content, '3');
    expect(loadRecoveryData(ENTITY_ID)?.content).toBe(content);
    expect(hasUnsavedChanges(ENTITY_ID, JSON.stringify({ type: 'doc', content: [] }))).toBe(true);
  });

  it('discards recovery when the body was saved since', () => {
    const content = JSON.stringify({
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'draft' }] }],
    });
    saveRecoveryData(ENTITY_ID, 'Title', content, '3');
    expect(hasUnsavedChanges(ENTITY_ID, content, '4')).toBe(false);
    expect(loadRecoveryData(ENTITY_ID)).toBeNull();
  });

  it('keeps recovery while the body version is unchanged (lock or field writes only)', () => {
    const content = JSON.stringify({
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'draft' }] }],
    });
    saveRecoveryData(ENTITY_ID, 'Title', content, '3');
    expect(hasUnsavedChanges(ENTITY_ID, JSON.stringify({ type: 'doc', content: [] }), '3')).toBe(true);
  });

  it('rejects oversized payloads', () => {
    const huge = JSON.stringify({
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'x'.repeat(RECOVERY_MAX_CONTENT_BYTES) }],
        },
      ],
    });
    expect(saveRecoveryData(ENTITY_ID, 'Title', huge)).toEqual({ status: 'too_large' });
    expect(loadRecoveryData(ENTITY_ID)).toBeNull();
  });

  it('reports storage failures instead of throwing', () => {
    const content = JSON.stringify({ type: 'doc', content: [] });
    const original = Storage.prototype.setItem;
    const quota = new Error('QuotaExceededError');
    Storage.prototype.setItem = () => {
      throw quota;
    };
    try {
      expect(saveRecoveryData(ENTITY_ID, 'Title', content)).toEqual({ status: 'failed', error: quota });
    } finally {
      Storage.prototype.setItem = original;
    }
  });
});
