import { Node } from '@tiptap/core';
import { describe, expect, it } from 'bun:test';
import { renderBlockEditorHtml } from './renderBlockEditorHtml';
import type { EditorPackRegistry } from './resolveEditorPackBindings';

const standings = Node.create({
  name: 'standings',
  group: 'block',
  atom: true,
  addAttributes() {
    return {
      competition: { default: '' },
    };
  },
  parseHTML: () => [{ tag: 'div[data-type="standings"]' }],
  renderHTML: ({ HTMLAttributes }) => [
    'div',
    {
      'data-type': 'standings',
      'data-competition': HTMLAttributes.competition as string,
    },
  ],
});

const registry: EditorPackRegistry = [{ pack: { id: 'sports', nodes: [standings] } }];

describe('renderBlockEditorHtml', () => {
  it('keeps stored pack nodes missing from authoring metadata, including JSON strings', () => {
    const content = JSON.stringify({ type: 'doc', content: [
      { type: 'paragraph', content: [{ type: 'text', text: 'Score' }] },
      { type: 'standings', attrs: { competition: 'League' } },
    ] });
    const html = renderBlockEditorHtml({ content, registry, enabledNodeTypes: ['paragraph'] });
    expect(html).toContain('<p>Score</p>');
    expect(html).toContain('data-competition="League"');
    expect(renderBlockEditorHtml({ content, packs: [{ pack: registry[0].pack, enabled: false }] }))
      .toContain('Score');
  });

  it('renders domain nodes when registry resolves the pack', () => {
    const html = renderBlockEditorHtml({
      registry,
      content: {
        type: 'doc',
        content: [
          {
            type: 'standings',
            attrs: { competition: 'League' },
          },
        ],
      },
    });
    expect(html).toContain('data-type="standings"');
    expect(html).toContain('League');
  });

  it('renders tables, mentions, code languages and alignment', () => {
    const cell = (type: string, text: string) => ({
      type,
      attrs: { colwidth: type === 'tableHeader' ? '120' : [null] },
      content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
    });
    const html = renderBlockEditorHtml({
      content: {
        type: 'doc',
        content: [
          {
            type: 'table',
            content: [
              { type: 'tableRow', content: [cell('tableHeader', 'Name')] },
              { type: 'tableRow', content: [cell('tableCell', 'Ada')] },
            ],
          },
          {
            type: 'paragraph',
            attrs: { textAlign: 'center' },
            content: [{ type: 'mention', attrs: { id: 'u-1', label: 'Ada' } }],
          },
          { type: 'codeBlock', attrs: { language: 'typescript' }, content: [{ type: 'text', text: 'const a = 1;' }] },
        ],
      },
    });
    expect(html).toContain('<th');
    expect(html).toContain('<td');
    expect(html).toContain('data-type="mention"');
    expect(html).toContain('data-id="u-1"');
    expect(html).toContain('style="text-align: center;"');
    expect(html).toContain('class="language-typescript"');
  });

  it('reports a missing DOM instead of returning an empty export', () => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'document');
    if (!descriptor) throw new Error('Expected the test DOM');
    try {
      Object.defineProperty(globalThis, 'document', { configurable: true, value: undefined });
      expect(() => renderBlockEditorHtml({ content: { type: 'doc', content: [
        { type: 'paragraph', content: [{ type: 'text', text: 'Keep me' }] },
      ] } })).toThrow('requires a browser DOM');
    } finally {
      Object.defineProperty(globalThis, 'document', descriptor);
    }
  });

  it('returns legacy HTML strings unchanged', () => {
    expect(renderBlockEditorHtml({ content: '<p>legacy</p>' })).toBe('<p>legacy</p>');
  });
});
