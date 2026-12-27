import { describe, expect, it } from 'bun:test';
import { Node } from '@tiptap/core';
import {
  CURRENT_SCHEMA_VERSION,
  LEGACY_SCHEMA_VERSION,
  buildContentMetadata,
  enabledNodeTypesForPacks,
  migrateDocumentContent,
  parseTipTapDocumentJson,
  resolveSchemaVersion,
} from './contentSchema';

describe('contentSchema', () => {
  it('repairs legacy table widths without changing valid nodes or mutating the original', () => {
    const cell = (colwidth: unknown) => ({ type: 'tableCell', attrs: { colwidth, colspan: 2 } });
    const doc = { type: 'doc', content: [
      cell([0, 90]), cell([null, '90']), cell([-1, {}]),
      { type: 'tableHeader', attrs: { colwidth: '40,80' } },
      { type: 'custom', attrs: { colwidth: 'free' } },
    ] };
    const repaired = migrateDocumentContent(doc, CURRENT_SCHEMA_VERSION);
    const nodes = repaired.content as typeof doc.content;
    expect(nodes[0]).toBe(doc.content[0]);
    expect(nodes[1]).toEqual(cell([0, 90]));
    expect(nodes[2]).toEqual(cell(null));
    expect(nodes[3].attrs.colwidth).toEqual([40, 80]);
    expect(nodes[4]).toBe(doc.content[4]);
    expect(doc.content[1]).toEqual(cell([null, '90']));
    expect(parseTipTapDocumentJson(JSON.stringify(doc))).toEqual({ ok: true, doc: repaired });
    expect(migrateDocumentContent(repaired, CURRENT_SCHEMA_VERSION)).toBe(repaired);
  });

  it('treats missing schemaVersion as legacy 0', () => {
    expect(resolveSchemaVersion(undefined)).toBe(LEGACY_SCHEMA_VERSION);
    expect(resolveSchemaVersion({})).toBe(LEGACY_SCHEMA_VERSION);
    expect(resolveSchemaVersion({ schemaVersion: 1 })).toBe(1);
  });

  it('migrates v0/v1 docs without toggle nodes as structural identity', () => {
    const doc = { type: 'doc', content: [{ type: 'paragraph' }] };
    expect(migrateDocumentContent(doc, 0)).toEqual(doc);
    expect(migrateDocumentContent(doc, 1)).toEqual(doc);
    expect(CURRENT_SCHEMA_VERSION).toBe(3);
  });

  it('rejects HTML / non-document JSON for saves', () => {
    expect(parseTipTapDocumentJson('<p>hi</p>').ok).toBe(false);
    expect(parseTipTapDocumentJson('{"type":"paragraph"}').ok).toBe(false);
    expect(parseTipTapDocumentJson('{"type":"doc","content":[]}').ok).toBe(true);
    expect(parseTipTapDocumentJson('').ok).toBe(true);
  });

  it('records schemaVersion and the enabled packs\' node types in metadata', () => {
    const node = (name: string) => Node.create({ name, group: 'block' });
    const packs = [
      { pack: { id: 'people', nodes: [node('personCard')] }, enabled: true },
      { pack: { id: 'scripts', nodes: [node('sceneCue')] }, enabled: false },
    ];
    const meta = buildContentMetadata({ packs, existing: { ownerId: 'owner-1' } });
    expect(meta.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(meta.ownerId).toBe('owner-1');
    const types = enabledNodeTypesForPacks(packs);
    expect(types).toContain('paragraph');
    expect(types).toContain('personCard');
    expect(types).not.toContain('sceneCue');
    expect(meta.enabledNodeTypes).toEqual(types);
  });
});
