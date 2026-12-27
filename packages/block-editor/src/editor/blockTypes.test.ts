import { afterEach, describe, expect, it } from 'bun:test';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { BLOCK_TYPE_OPTIONS, activeBlockType, setBlockType } from './blockTypes';

let editor: Editor | null = null;

function createEditor(content: string) {
  editor = new Editor({
    extensions: [StarterKit.configure({ trailingNode: false }), TaskList, TaskItem.configure({ nested: true })],
    content,
  });
  editor.commands.setTextSelection(2);
  return editor;
}

afterEach(() => {
  editor?.destroy();
  editor = null;
});

describe('blockTypes', () => {
  it('reads the innermost block type', () => {
    expect(activeBlockType(createEditor('<p>Text</p>'))).toBe('paragraph');
    editor?.destroy();
    expect(activeBlockType(createEditor('<h2>Title</h2>'))).toBe('heading2');
    editor?.destroy();
    expect(activeBlockType(createEditor('<blockquote><ul><li><p>Item</p></li></ul></blockquote>'))).toBe(
      'bulletList',
    );
  });

  it.each(BLOCK_TYPE_OPTIONS.map((option) => option.id))('turns a paragraph into %s', (type) => {
    const ed = createEditor('<p>Hello</p>');
    expect(setBlockType(ed, type)).toBe(true);
    expect(activeBlockType(ed)).toBe(type);
    expect(ed.state.doc.textContent).toBe('Hello');
  });

  it('keeps a list when its own type is chosen again', () => {
    const ed = createEditor('<ul><li><p>Item</p></li></ul>');
    const before = ed.getJSON();
    expect(setBlockType(ed, 'bulletList')).toBe(true);
    expect(ed.getJSON()).toEqual(before);
  });

  it('unwraps a list before applying a heading', () => {
    const ed = createEditor('<ul><li><p>Item</p></li></ul>');
    setBlockType(ed, 'heading1');
    expect(ed.getJSON().content).toEqual([
      { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Item' }] },
    ]);
  });
});
