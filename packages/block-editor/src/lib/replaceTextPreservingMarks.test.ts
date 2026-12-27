import { afterEach, describe, expect, it } from 'bun:test';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import {
  collectCommonMarks,
  replaceTextPreservingMarks,
} from './replaceTextPreservingMarks';

const editors: Editor[] = [];

afterEach(() => {
  while (editors.length) {
    editors.pop()?.destroy();
  }
});

function makeEditor(html: string): Editor {
  const element = document.createElement('div');
  document.body.appendChild(element);
  const editor = new Editor({
    element,
    extensions: [StarterKit],
    content: html,
  });
  editors.push(editor);
  return editor;
}

describe('replaceTextPreservingMarks', () => {
  it('keeps bold marks when replacing selected text', () => {
    const editor = makeEditor('<p><strong>hello</strong> world</p>');
    const from = 1;
    const to = 6; // "hello"
    expect(collectCommonMarks(editor, from, to).some((m) => m.type.name === 'bold')).toBe(true);

    replaceTextPreservingMarks(editor, from, to, 'hola');
    const html = editor.getHTML();
    expect(html).toContain('<strong>hola</strong>');
    expect(html).toContain('world');
  });
});
