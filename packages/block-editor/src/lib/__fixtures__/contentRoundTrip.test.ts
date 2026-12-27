/**
 * Characterization: JSON → editor → JSON coverage for the fixture corpus.
 * HTML round-trip is asserted only for core nodes that currently serialize attrs.
 */

import { afterEach, describe, expect, it } from 'bun:test';
import type { Editor, JSONContent } from '@tiptap/core';
import {
  createFixtureEditor,
  destroyFixtureEditor,
  loadWithAllPacks,
  loadWithSportsPreserved,
} from '../testing/createFixtureEditor';
import { stubAllDomainPackBindings } from '../testing/stubDomainPacks';
import {
  CORE_MARKS_DOC,
  FULL_CORPUS_DOC,
  collectNodeTypes,
  missingKnownNodeTypes,
} from './documents';
import {
  ALL_KNOWN_CONTENT_NODE_TYPES,
  FIXTURE_SCHEMA_VERSION,
  NODE_TYPES_BY_PACK,
} from '../testing/schemaManifest';

const editors: Editor[] = [];

afterEach(() => {
  while (editors.length) {
    const editor = editors.pop();
    if (editor) destroyFixtureEditor(editor);
  }
});

function track(editor: Editor): Editor {
  editors.push(editor);
  return editor;
}

function topLevelTypes(doc: JSONContent): string[] {
  return (doc.content ?? []).map((node) => node.type ?? '');
}

describe('fixture schema manifest', () => {
  it('records schema version 0 for Phase 0 fixtures', () => {
    expect(FIXTURE_SCHEMA_VERSION).toBe(0);
  });

  it('lists every known content node type in the full corpus', () => {
    expect(missingKnownNodeTypes(FULL_CORPUS_DOC)).toEqual([]);
    expect(ALL_KNOWN_CONTENT_NODE_TYPES.length).toBeGreaterThan(30);
    expect(NODE_TYPES_BY_PACK.broadcasting).toContain('tvScript');
  });
});

describe('JSON → editor → JSON round-trip', () => {
  it('preserves every top-level node type in the full corpus when all packs are registered', () => {
    const editor = track(loadWithAllPacks(FULL_CORPUS_DOC));
    const loaded = editor.getJSON();
    const expected = new Set(topLevelTypes(FULL_CORPUS_DOC));
    const actual = new Set(topLevelTypes(loaded));

    for (const type of expected) {
      expect(actual.has(type), `missing after load: ${type}`).toBe(true);
    }
  });

  it('a disabled sports pack preserves sports nodes via preservation packs', () => {
    const editor = track(loadWithSportsPreserved(FULL_CORPUS_DOC));
    const types = new Set(topLevelTypes(editor.getJSON()));
    expect(types.has('fixture')).toBe(true);
    expect(types.has('standings')).toBe(true);
    expect(types.has('wikiPerson')).toBe(true);
  });

  it('preserves structured attribute payloads that TipTap keeps in JSON', () => {
    const editor = track(loadWithAllPacks(FULL_CORPUS_DOC));
    const standings = editor.getJSON().content?.find((node) => node.type === 'standings');
    const tvScript = editor.getJSON().content?.find((node) => node.type === 'tvScript');
    const social = editor.getJSON().content?.find((node) => node.type === 'socialEmbed');

    expect(standings?.attrs?.rows).toEqual([{ position: 1, team: 'Home', points: 3 }]);
    expect(standings?.attrs?.highlightedTeams).toEqual(['Home']);
    expect(tvScript?.content?.[0]?.type).toBe('tvSegment');
    expect(tvScript?.content?.[0]?.attrs?.id).toBe('seg-1');
    expect(tvScript?.content?.[0]?.content?.[0]?.content?.[0]).toMatchObject({
      type: 'text',
      text: 'Good evening',
    });
    expect(social?.attrs?.platforms).toEqual(['twitter', 'facebook']);
  });

  it('keeps core marks and nested list structure', () => {
    const editor = track(loadWithSportsPreserved(CORE_MARKS_DOC));
    const types = collectNodeTypes(editor.getJSON());

    expect(types.has('heading')).toBe(true);
    expect(types.has('bulletList')).toBe(true);
    expect(types.has('taskItem')).toBe(true);
    expect(types.has('callout')).toBe(true);
    expect(types.has('details')).toBe(true);
    expect(types.has('detailsSummary')).toBe(true);
    expect(types.has('detailsContent')).toBe(true);
    expect(types.has('bold') || editor.getHTML().includes('<strong>')).toBe(true);
  });
});

describe('HTML round-trip (supported core path)', () => {
  it('round-trips callout through getHTML → setContent', () => {
    const source: JSONContent = {
      type: 'doc',
      content: [
        {
          type: 'callout',
          attrs: { type: 'warning' },
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'hello' }] }],
        },
      ],
    };
    const editor = track(createFixtureEditor(source));
    const html = editor.getHTML();
    expect(html).toContain('data-callout');
    expect(html).toContain('data-type="warning"');

    editor.commands.setContent(html);
    const reloaded = editor.getJSON().content?.[0];
    expect(reloaded?.type).toBe('callout');
    expect(reloaded?.attrs?.type).toBe('warning');
  });

  it('preserves standings structured attrs in JSON (HTML serialization owned by Journal sports pack)', () => {
    const source: JSONContent = {
      type: 'doc',
      content: [
        {
          type: 'standings',
          attrs: {
            competition: 'League',
            rows: [{ position: 1, team: 'Home', points: 3 }],
            highlightedTeams: ['Home'],
          },
        },
      ],
    };
    const editor = track(createFixtureEditor(source, { packs: stubAllDomainPackBindings() }));
    const node = editor.getJSON().content?.[0];
    expect(node?.type).toBe('standings');
    expect(node?.attrs?.rows).toEqual([{ position: 1, team: 'Home', points: 3 }]);
    expect(node?.attrs?.highlightedTeams).toEqual(['Home']);
    expect(node?.attrs?.competition).toBe('League');
  });
});
