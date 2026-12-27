import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { afterEach, beforeAll, describe, expect, it } from 'bun:test';
import { MentionNode } from '../extensions/MentionNode';
import { MentionMenu } from './MentionMenu';

const members = [
  { id: 'u-1', name: 'Ayşe Yılmaz' },
  { id: 'u-2', name: 'Mehmet Kaya', avatarUrl: null },
];

function mountEditor() {
  const element = document.createElement('div');
  document.body.append(element);
  // jsdom only focuses a contenteditable that has a tabindex.
  const editor = new Editor({
    element,
    extensions: [StarterKit.configure({ trailingNode: false }), MentionNode],
    content: '<p>Hi</p>',
    editorProps: { attributes: { tabindex: '0' } },
  });
  render(<MentionMenu editor={editor} members={members} translate={(key) => key === 'chrome.mention.noResults' ? 'No people found' : key} />);
  return editor;
}

function type(editor: Editor, text: string) {
  act(() => {
    editor.commands.setTextSelection(editor.state.doc.content.size - 1);
    editor.view.focus();
    editor.commands.insertContent(text);
  });
}

beforeAll(() => {
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

describe('MentionMenu', () => {
  it('lists members on `@` and narrows by name', async () => {
    const editor = mountEditor();
    type(editor, ' @meh');
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(1));
    expect(screen.getByRole('option', { name: /Mehmet Kaya/ })).toBeInTheDocument();
    editor.destroy();
  });

  it('inserts a mention node for the chosen member', async () => {
    const editor = mountEditor();
    type(editor, ' @ay');
    await screen.findByRole('option', { name: /Ayşe Yılmaz/ });
    fireEvent.keyDown(editor.view.dom, { key: 'Enter' });
    await waitFor(() =>
      expect(editor.getJSON().content?.[0]?.content).toEqual([
        { type: 'text', text: 'Hi ' },
        { type: 'mention', attrs: { id: 'u-1', label: 'Ayşe Yılmaz', mentionSuggestionChar: '@' } },
        { type: 'text', text: ' ' },
      ]),
    );
    expect(editor.getHTML()).toContain('data-id="u-1"');
    editor.destroy();
  });

  it('shows the empty state when nobody matches', async () => {
    const editor = mountEditor();
    type(editor, ' @zzz');
    expect(await screen.findByText('No people found')).toBeInTheDocument();
    editor.destroy();
  });
});
