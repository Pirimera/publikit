import { afterEach, describe, expect, it } from 'bun:test';
import { Editor, Node } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { Markdown } from '@tiptap/markdown';
import { Callout } from '../editor/extensions/CalloutExtension';
import { MentionNode } from '../editor/extensions/MentionNode';
import { MarkdownPaste } from '../editor/extensions/MarkdownPaste';
import { withMarkdownFallback } from '../editor/buildEditorExtensions';
import { getDocumentMarkdown, markdownFileName } from './documentMarkdown';
import { getDocumentOutline } from './documentOutline';

let editor: Editor | null = null;

function createEditor(content: string) {
  editor = new Editor({
    extensions: [StarterKit.configure({ trailingNode: false }), Callout, MentionNode, Markdown, MarkdownPaste],
    content,
  });
  return editor;
}

afterEach(() => {
  editor?.destroy();
  editor = null;
});

describe('getDocumentMarkdown', () => {
  it('prefixes the title and serializes callouts and mentions', () => {
    const ed = createEditor(
      '<h2>Intro</h2><p>Hi <span data-type="mention" data-id="u1" data-label="Ada"></span></p>' +
        '<div data-callout data-type="warning"><p>Careful</p></div>',
    );
    const markdown = getDocumentMarkdown(ed, 'My doc');
    expect(markdown).toMatch(/^# My doc\n\n## Intro\n/);
    expect(markdown).toContain('@Ada');
    expect(markdown).toContain('> [!WARNING]');
    expect(markdown).toContain('> Careful');
  });

  it('keeps the text of pack nodes that define no markdown renderer', () => {
    const PackScript = Node.create({
      name: 'packScript',
      group: 'block',
      content: 'inline*',
      parseHTML: () => [{ tag: 'div[data-pack-script]' }],
      renderHTML: () => ['div', { 'data-pack-script': '' }, 0],
    });
    const PackBox = Node.create({
      name: 'packBox',
      group: 'block',
      content: 'block+',
      parseHTML: () => [{ tag: 'section[data-pack-box]' }],
      renderHTML: () => ['section', { 'data-pack-box': '' }, 0],
    });
    editor = new Editor({
      extensions: [StarterKit, Markdown, withMarkdownFallback(PackScript), withMarkdownFallback(PackBox)],
      content: '<div data-pack-script>Cue <strong>two</strong></div><section data-pack-box><p>A</p><p>B</p></section>',
    });
    expect(getDocumentMarkdown(editor)).toBe('Cue **two**\n\nA\n\nB\n');
  });

  it('returns null without the markdown extension', () => {
    editor = new Editor({ extensions: [StarterKit], content: '<p>x</p>' });
    expect(getDocumentMarkdown(editor)).toBeNull();
  });
});

describe('MarkdownPaste', () => {
  function paste(ed: Editor, data: Record<string, string>) {
    const event = new Event('paste', { bubbles: true, cancelable: true }) as ClipboardEvent;
    Object.defineProperty(event, 'clipboardData', {
      value: { getData: (type: string) => data[type] ?? '', types: Object.keys(data), files: [], items: [] },
    });
    ed.view.someProp('handlePaste', (handler) => handler(ed.view, event, ed.state.selection.content()));
  }

  it('parses markdown-looking plain text into blocks', () => {
    const ed = createEditor('<p></p>');
    paste(ed, { 'text/plain': '## Title\n\n- one\n- two' });
    expect(ed.getJSON().content?.map((node) => node.type)).toEqual(expect.arrayContaining(['heading', 'bulletList']));
  });

  it('leaves html clipboards to the default handler', () => {
    const ed = createEditor('<p></p>');
    paste(ed, { 'text/plain': '## Title', 'text/html': '<p>## Title</p>' });
    expect(ed.state.doc.firstChild?.type.name).toBe('paragraph');
    expect(ed.state.doc.textContent).toBe('');
  });
});

describe('getDocumentOutline', () => {
  it('lists non-empty headings in order with levels and positions', () => {
    const ed = createEditor('<h1>A</h1><p>x</p><h2>B</h2><h3> </h3><h3>C</h3>');
    const outline = getDocumentOutline(ed.state.doc);
    expect(outline.map(({ level, text }) => ({ level, text }))).toEqual([
      { level: 1, text: 'A' },
      { level: 2, text: 'B' },
      { level: 3, text: 'C' },
    ]);
    for (const heading of outline) {
      expect(ed.state.doc.nodeAt(heading.pos)?.type.name).toBe('heading');
    }
  });
});

describe('markdownFileName', () => {
  it('strips path-unsafe characters and falls back when empty', () => {
    expect(markdownFileName('Q3: plan / draft?', 'Untitled')).toBe('Q3 plan draft.md');
    expect(markdownFileName('  ', 'Untitled')).toBe('Untitled.md');
  });
});
