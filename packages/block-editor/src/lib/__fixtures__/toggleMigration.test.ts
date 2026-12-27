import { describe, expect, it } from 'bun:test';
import { Editor } from '@tiptap/core';
import {
  CURRENT_SCHEMA_VERSION,
  migrateDocumentContent,
  migrateToggleNodesToDetails,
} from '../contentSchema';
import { buildEditorExtensions } from '../../editor/buildEditorExtensions';

const TOGGLE_DOC = {
  type: 'doc',
  content: [
    {
      type: 'toggle',
      attrs: { open: true, summary: 'Notes' },
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'Hidden body' }],
        },
      ],
    },
  ],
};

describe('schema v2 toggle → details migration', () => {
  it('rewrites toggle nodes into details/summary/content', () => {
    const migrated = migrateToggleNodesToDetails(TOGGLE_DOC);
    expect(migrated).toEqual({
      type: 'doc',
      content: [
        {
          type: 'details',
          attrs: { open: true },
          content: [
            {
              type: 'detailsSummary',
              content: [{ type: 'text', text: 'Notes' }],
            },
            {
              type: 'detailsContent',
              content: [
                {
                  type: 'paragraph',
                  content: [{ type: 'text', text: 'Hidden body' }],
                },
              ],
            },
          ],
        },
      ],
    });
  });

  it('migrateDocumentContent from v1 produces loadable Details JSON', () => {
    const migrated = migrateDocumentContent(TOGGLE_DOC, 1);
    expect(CURRENT_SCHEMA_VERSION).toBeGreaterThanOrEqual(2);

    const editor = new Editor({
      extensions: buildEditorExtensions({
        flags: {
          broadcasting: false,
          publishing: false,
          wiki: false,
          sports: false,
          enableHighlight: true,
        },
        includeEditorChrome: false,
        preserveDisabledPacks: true,
      }),
      content: migrated,
      enableContentCheck: true,
    });

    const json = editor.getJSON();
    expect(JSON.stringify(json)).not.toContain('"type":"toggle"');
    expect(JSON.stringify(json)).toContain('"type":"details"');
    expect(editor.getText()).toContain('Notes');
    expect(editor.getText()).toContain('Hidden body');
    editor.destroy();
  });
});
