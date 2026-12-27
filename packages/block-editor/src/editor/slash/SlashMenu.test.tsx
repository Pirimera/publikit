import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { afterEach, beforeAll, describe, expect, it } from 'bun:test';
import type { EditorSlashCategory } from '../../types/extension-pack';
import {
  CORE_SLASH_CATEGORIES,
  coreSlashCommands,
  filterSlashCommands,
  type CommandItem,
} from '../extensions/slashCommandItems';
import { SlashMenu } from './SlashMenu';

const items = filterSlashCommands(coreSlashCommands, {
  mediaPickerAvailable: false,
  imageUploadAvailable: false,
});

function mountEditor({
  translate = (key: string) => key,
  menuItems = items,
  categories = CORE_SLASH_CATEGORIES,
}: {
  translate?: (key: string) => string;
  menuItems?: readonly CommandItem[];
  categories?: readonly EditorSlashCategory[];
} = {}) {
  const element = document.createElement('div');
  document.body.append(element);
  // jsdom only focuses a contenteditable that has a tabindex.
  const editor = new Editor({
    element,
    // No trailing paragraph, so a block split by Enter would show in the JSON.
    extensions: [StarterKit.configure({ trailingNode: false })],
    content: '<p></p>',
    editorProps: { attributes: { tabindex: '0' } },
  });
  render(
    <SlashMenu editor={editor} items={menuItems} categories={categories} translate={translate} />,
  );
  return editor;
}

function type(editor: Editor, text: string) {
  act(() => {
    // `commands.focus` defers to a frame; focus the view directly so the menu sees a caret.
    editor.commands.setTextSelection(editor.state.doc.content.size - 1);
    editor.view.focus();
    editor.commands.insertContent(text);
  });
}

beforeAll(() => {
  // jsdom has no layout; ProseMirror measures caret ranges when scrolling and placing the menu.
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

describe('SlashMenu', () => {
  it('runs the selected command even if another pack uses the same title', async () => {
    const called: string[] = [];
    const editor = mountEditor({
      translate: (key) => key === 'chrome.triggerMatches' ? 'Sonuçlar' : key,
      menuItems: ['first', 'second'].map((id) => ({
        ...items[0], title: 'Same', description: id, command: () => { called.push(id); },
      })),
    });
    type(editor, '/');
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(2));
    expect(screen.getByText('Sonuçlar')).toBeInTheDocument();
    fireEvent.keyDown(editor.view.dom, { key: 'Enter' });
    expect(called).toEqual(['first']);
    editor.destroy();
  });

  it('opens on `/` with grouped items', async () => {
    const editor = mountEditor();
    type(editor, '/');
    const list = await screen.findByRole('listbox');
    expect(list).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /Heading 1/ })).toBeInTheDocument();
    expect(screen.getByText('Lists')).toBeInTheDocument();
    editor.destroy();
  });

  it('narrows by keyword and hides media items without a host picker', async () => {
    const editor = mountEditor();
    type(editor, '/h2');
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(1));
    expect(screen.getByRole('option', { name: /Heading 2/ })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /Media Library/ })).not.toBeInTheDocument();
    editor.destroy();
  });

  it('matches the translated title', async () => {
    const tr: Record<string, string> = { 'chrome.slash.items.heading2.title': 'Başlık 2' };
    const editor = mountEditor({ translate: (key) => tr[key] ?? key });
    type(editor, '/başlık');
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(1));
    expect(screen.getByRole('option', { name: /Başlık 2/ })).toBeInTheDocument();
    editor.destroy();
  });

  it('groups pack items under the pack category, and unknown categories under Advanced', async () => {
    const packItem = (title: string, category: string): CommandItem => ({
      title,
      description: title,
      icon: null,
      category,
      command: () => undefined,
    });
    const editor = mountEditor({
      menuItems: [packItem('Wiki link', 'wiki'), packItem('Stray', 'missing')],
      categories: [
        ...CORE_SLASH_CATEGORIES,
        { id: 'wiki', labelKey: 'wiki:slash.category', label: 'Wiki', icon: null },
      ],
    });
    type(editor, '/');
    const wiki = await screen.findByRole('group', { name: 'Wiki' });
    expect(within(wiki).getByRole('option', { name: /Wiki link/ })).toBeInTheDocument();
    const advanced = screen.getByRole('group', { name: 'Advanced' });
    expect(within(advanced).getByRole('option', { name: /Stray/ })).toBeInTheDocument();
    editor.destroy();
  });

  it('Enter runs the highlighted item over the trigger instead of splitting the block', async () => {
    const editor = mountEditor();
    type(editor, '/h2');
    await screen.findByRole('option', { name: /Heading 2/ });
    fireEvent.keyDown(editor.view.dom, { key: 'Enter' });
    await waitFor(() =>
      expect(editor.getJSON().content).toEqual([{ type: 'heading', attrs: { level: 2 } }]),
    );
    expect(editor.state.selection.$head.parent.type.name).toBe('heading');
    editor.destroy();
  });

  it('ArrowDown moves the highlight without moving the caret', async () => {
    const editor = mountEditor();
    type(editor, '/');
    await screen.findByRole('listbox');
    const caret = editor.state.selection.from;
    fireEvent.keyDown(editor.view.dom, { key: 'ArrowDown' });
    fireEvent.keyDown(editor.view.dom, { key: 'Enter' });
    await waitFor(() =>
      expect(editor.getJSON().content?.[0]).toEqual({ type: 'heading', attrs: { level: 1 } }),
    );
    expect(caret).toBe(2);
    editor.destroy();
  });
});
