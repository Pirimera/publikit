import { describe, expect, it } from 'bun:test';
import type { EditorPackBinding } from '../editor/buildEditorExtensions';
import type { EditorEntity, EntityDocument } from '../types';
import type { EditorPackMigration } from '../types/extension-pack';
import {
  applyPackMigrations,
  documentToEditorEntity,
  editorEntityToDocumentUpdate,
  mergeServerOwnedFields,
} from './mapEntityDocument';

const working: EditorEntity = {
  id: 'e1',
  title: 'Local title',
  content: '{"type":"doc","content":[]}',
  status: 'draft',
  autoSave: true,
  channelId: 'old-channel',
  version: '3',
};

const server: EditorEntity = {
  ...working,
  title: 'Server title',
  content: '{"type":"doc","content":[{"type":"paragraph"}]}',
  status: 'published',
  channelId: 'new-channel',
  scheduledAt: '2026-11-02T09:00:00.000Z',
  version: '4',
};

describe('mergeServerOwnedFields', () => {
  it('keeps local title/body and takes server-written fields', () => {
    const merged = mergeServerOwnedFields(working, server, { adoptVersion: false });
    expect(merged.title).toBe('Local title');
    expect(merged.content).toBe(working.content);
    expect(merged.channelId).toBe('new-channel');
    expect(merged.status).toBe('published');
    expect(merged.scheduledAt).toBe('2026-11-02T09:00:00.000Z');
    // Locked mode: a newer body version means someone else saved the body — keep
    // ours so the next save conflicts instead of overwriting their edit.
    expect(merged.version).toBe('3');
  });

  it('adopts the server body version when collaborating', () => {
    expect(mergeServerOwnedFields(working, server, { adoptVersion: true }).version).toBe('4');
  });
});

describe('applyPackMigrations', () => {
  const renameLegacy: EditorPackMigration = {
    toVersion: 3,
    migrate: (doc) => JSON.parse(JSON.stringify(doc).replaceAll('"legacyNode"', '"currentNode"')),
  };
  const packs: EditorPackBinding[] = [
    { pack: { id: 'demo', nodes: [], migrations: [renameLegacy] }, enabled: false },
  ];
  const legacyBody = JSON.stringify({ type: 'doc', content: [{ type: 'legacyNode' }] });

  it('runs a pack migration over a body stored before it, even for a preserve-only pack', () => {
    const migrated = applyPackMigrations({ ...working, content: legacyBody, storedSchemaVersion: 2 }, packs);
    expect(JSON.parse(migrated.content).content[0].type).toBe('currentNode');
  });

  it('returns the same entity when the body is already current', () => {
    const current = { ...working, content: legacyBody, storedSchemaVersion: 3 };
    expect(applyPackMigrations(current, packs)).toBe(current);
  });

  it('keeps the stored version from core mapping so packs can migrate later', () => {
    const entity = documentToEditorEntity({
      id: 'e1',
      title: 't',
      content: { type: 'doc', content: [] },
      status: 'draft',
      metadata: { schemaVersion: 2 },
    } as EntityDocument);
    expect(entity.storedSchemaVersion).toBe(2);
  });
});

it('blocks downgrades even when only the raw server metadata has a newer version', () => {
  const barrier = { ok: false, error: 'write_barrier' };
  expect(editorEntityToDocumentUpdate({ ...working, storedSchemaVersion: 999 }, [])).toEqual(barrier);
  expect(editorEntityToDocumentUpdate(working, [], { schemaVersion: 999 })).toEqual(barrier);
});
