import { afterEach, describe, expect, it } from 'bun:test';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import {
  blockPositionAtSelection,
  deleteBlock,
  duplicateBlock,
  moveBlock,
} from './blockOperations';

let editor: Editor | null = null;

function createEditor(content: string) {
  editor = new Editor({ extensions: [StarterKit.configure({ trailingNode: false })], content });
  return editor;
}

function blockPos(ed: Editor): number {
  const pos = blockPositionAtSelection(ed.state);
  if (pos == null) throw new Error('expected a block at the selection');
  return pos;
}

function texts(ed: Editor) {
  const out: string[] = [];
  ed.state.doc.forEach((node) => out.push(node.textContent));
  return out;
}

afterEach(() => {
  editor?.destroy();
  editor = null;
});

describe('blockOperations', () => {
  it('moves a block down and back up, keeping the caret in it', () => {
    const ed = createEditor('<p>One</p><p>Two</p><p>Three</p>');
    ed.commands.setTextSelection(3);
    expect(moveBlock(ed, 0, 'down')).toBe(true);
    expect(texts(ed)).toEqual(['Two', 'One', 'Three']);
    expect(ed.state.selection.$from.parent.textContent).toBe('One');

    expect(moveBlock(ed, blockPos(ed), 'up')).toBe(true);
    expect(texts(ed)).toEqual(['One', 'Two', 'Three']);
  });

  it('does not move past the edge', () => {
    const ed = createEditor('<p>One</p><p>Two</p>');
    expect(moveBlock(ed, 0, 'up')).toBe(false);
  });

  it('moves list items among their siblings', () => {
    const ed = createEditor('<ul><li><p>A</p></li><li><p>B</p></li></ul>');
    ed.commands.setTextSelection(3);
    const pos = blockPos(ed);
    expect(ed.state.doc.nodeAt(pos)?.type.name).toBe('listItem');
    moveBlock(ed, pos, 'down');
    expect(ed.state.doc.firstChild?.textContent).toBe('BA');
    expect(ed.state.doc.childCount).toBe(1);
  });

  it('duplicates and deletes a block', () => {
    const ed = createEditor('<h2>Title</h2><p>Body</p>');
    duplicateBlock(ed, 0);
    expect(texts(ed)).toEqual(['Title', 'Title', 'Body']);
    expect(ed.state.doc.child(1).type.name).toBe('heading');
    deleteBlock(ed, 0);
    expect(texts(ed)).toEqual(['Title', 'Body']);
  });
});
