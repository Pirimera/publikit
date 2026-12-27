import { afterEach, describe, expect, it } from 'bun:test';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { Callout } from './CalloutExtension';

let editor: Editor | null = null;

function createEditor(content: string) {
  editor = new Editor({ extensions: [StarterKit.configure({ trailingNode: false }), Callout], content });
  return editor;
}

afterEach(() => {
  editor?.destroy();
  editor = null;
});

describe('Callout', () => {
  it('falls back to info for an unknown type', () => {
    const ed = createEditor('<div data-callout data-type="javascript:alert(1)"><p>Body</p></div>');
    expect(ed.getJSON().content?.[0]?.attrs).toEqual({ type: 'info' });
  });

  it('changes the type of the callout at the selection', () => {
    const ed = createEditor('<div data-callout data-type="info"><p>Body</p></div>');
    ed.commands.setTextSelection(3);
    expect(ed.commands.setCalloutType('warning')).toBe(true);
    expect(ed.getHTML()).toContain('data-type="warning"');
  });
});
