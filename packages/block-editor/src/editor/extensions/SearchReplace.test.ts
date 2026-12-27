import { afterEach, describe, expect, it } from 'bun:test';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { getSearchState, SearchReplace } from './SearchReplace';

let editor: Editor | null = null;

function createEditor(content: string) {
  editor = new Editor({ extensions: [StarterKit.configure({ trailingNode: false }), SearchReplace], content });
  return editor;
}

afterEach(() => {
  editor?.destroy();
  editor = null;
});

describe('SearchReplace', () => {
  it('finds case-insensitive matches per block and decorates them', () => {
    const ed = createEditor('<p>Cat cat</p><h2>CAT</h2>');
    ed.commands.openSearch('cat');
    const search = getSearchState(ed.state);
    expect(search.open).toBe(true);
    expect(search.matches).toHaveLength(3);
    expect(search.current).toBe(0);
    expect(search.decorations.find()).toHaveLength(3);
  });

  it('honours match case and Turkish dotted capitals keep offsets', () => {
    const ed = createEditor('<p>İstanbul istanbul</p>');
    ed.commands.openSearch('istanbul');
    expect(getSearchState(ed.state).matches.map((m) => ed.state.doc.textBetween(m.from, m.to))).toEqual([
      'istanbul',
    ]);
    ed.commands.setSearchQuery('istanbul', { caseSensitive: true });
    expect(getSearchState(ed.state).matches).toHaveLength(1);
    ed.commands.setSearchQuery('BUL', { caseSensitive: false });
    expect(getSearchState(ed.state).matches.map((m) => ed.state.doc.textBetween(m.from, m.to))).toEqual([
      'bul',
      'bul',
    ]);
  });

  it('cycles matches and selects the current one', () => {
    const ed = createEditor('<p>a b a b a</p>');
    ed.commands.openSearch('a');
    ed.commands.findNext();
    expect(getSearchState(ed.state).current).toBe(1);
    const { from, to } = ed.state.selection;
    expect(ed.state.doc.textBetween(from, to)).toBe('a');
    ed.commands.findPrevious();
    ed.commands.findPrevious();
    expect(getSearchState(ed.state).current).toBe(2);
  });

  it('replaces the current match and moves on to the next', () => {
    const ed = createEditor('<p>one two one</p>');
    ed.commands.openSearch('one');
    expect(ed.commands.replaceCurrent('three')).toBe(true);
    expect(ed.state.doc.textContent).toBe('three two one');
    const search = getSearchState(ed.state);
    expect(search.matches).toHaveLength(1);
    expect(search.current).toBe(0);
  });

  it('replaces every match in one step, undoable at once', () => {
    const ed = createEditor('<p>x-x</p><p>x</p>');
    ed.commands.openSearch('x');
    ed.commands.replaceAll('yy');
    expect(ed.state.doc.textContent).toBe('yy-yyyy');
    expect(getSearchState(ed.state).matches).toHaveLength(0);
    ed.commands.undo();
    expect(ed.state.doc.textContent).toBe('x-xx');
  });

  it('seeds the query from a single-line selection and keeps it after closing', () => {
    const ed = createEditor('<p>hello world</p>');
    ed.commands.setTextSelection({ from: 7, to: 12 });
    ed.commands.openSearch();
    expect(getSearchState(ed.state).query).toBe('world');
    ed.commands.closeSearch();
    const closed = getSearchState(ed.state);
    expect(closed.open).toBe(false);
    expect(closed.matches).toHaveLength(0);
    expect(closed.query).toBe('world');
  });

  it('treats regex characters literally', () => {
    const ed = createEditor('<p>a.b axb (c)</p>');
    ed.commands.openSearch('a.b');
    expect(getSearchState(ed.state).matches).toHaveLength(1);
    ed.commands.setSearchQuery('(c)');
    expect(getSearchState(ed.state).matches).toHaveLength(1);
  });
});
