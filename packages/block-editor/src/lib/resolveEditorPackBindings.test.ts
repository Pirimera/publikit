import { Node } from '@tiptap/core';
import { describe, expect, it } from 'bun:test';
import {
  collectDocumentNodeTypes,
  resolveEditorPackBindings,
  type EditorPackRegistry,
} from './resolveEditorPackBindings';

const sportsNode = Node.create({ name: 'standings', group: 'block', parseHTML: () => [], renderHTML: () => ['div'] });
const wikiNode = Node.create({ name: 'wikiPerson', group: 'block', parseHTML: () => [], renderHTML: () => ['div'] });

const sportsPack = { id: 'sports', nodes: [sportsNode] };
const wikiPack = { id: 'wiki', nodes: [wikiNode] };

const registry: EditorPackRegistry = [{ pack: sportsPack }, { pack: wikiPack }];

describe('resolveEditorPackBindings', () => {
  it('returns explicit packs unchanged', () => {
    const packs = [{ pack: sportsPack, enabled: false }];
    expect(resolveEditorPackBindings({ packs, registry })).toEqual(packs);
  });

  it('enables packs from enabledNodeTypes', () => {
    const result = resolveEditorPackBindings({
      registry,
      enabledNodeTypes: ['paragraph', 'standings'],
    });
    expect(result).toEqual([{ pack: sportsPack, enabled: true }]);
  });

  it('scans document content when metadata is absent', () => {
    const result = resolveEditorPackBindings({
      registry,
      content: {
        type: 'doc',
        content: [{ type: 'wikiPerson', attrs: {} }],
      },
    });
    expect(result).toEqual([{ pack: wikiPack, enabled: true }]);
  });

  it('unwraps i18n body maps before scanning', () => {
    const result = resolveEditorPackBindings({
      registry,
      content: {
        en: {
          type: 'doc',
          content: [{ type: 'standings', attrs: {} }],
        },
      },
    });
    expect(result.map((b) => b.pack.id)).toEqual(['sports']);
  });

  it('returns empty when only core nodes are present', () => {
    expect(
      resolveEditorPackBindings({
        registry,
        content: {
          type: 'doc',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'hi' }] }],
        },
      }),
    ).toEqual([]);
  });

  it('loads full registry for opaque HTML strings', () => {
    const result = resolveEditorPackBindings({
      registry,
      content: '<p>legacy</p>',
    });
    expect(result).toHaveLength(2);
    expect(result.every((b) => b.enabled)).toBe(true);
  });
});

describe('collectDocumentNodeTypes', () => {
  it('walks nested content', () => {
    const types = collectDocumentNodeTypes({
      type: 'doc',
      content: [
        {
          type: 'tvScript',
          content: [{ type: 'tvSegment', content: [{ type: 'paragraph' }] }],
        },
      ],
    });
    expect([...types].sort()).toEqual(['doc', 'paragraph', 'tvScript', 'tvSegment']);
  });
});
