import { Editor, type JSONContent } from '@tiptap/core';
import { afterEach, describe, expect, it } from 'bun:test';
import { buildEditorExtensions } from '../editor/buildEditorExtensions';
import { textMarksPluginKey } from '../editor/extensions/TextMarks';
import {
  getDocumentText,
  replaceDocumentText,
  revealDocumentRange,
  setDocumentTextMarks,
} from './documentText';

let editor: Editor | null = null;

function open(content: JSONContent[]): Editor {
  editor = new Editor({
    element: document.createElement('div'),
    extensions: buildEditorExtensions({}),
    content: { type: 'doc', content },
  });
  return editor;
}

afterEach(() => {
  editor?.destroy();
  editor = null;
});

type InlineMark = NonNullable<JSONContent['marks']>[number];
const text = (value: string, ...marks: InlineMark[]): JSONContent => ({
  type: 'text',
  text: value,
  ...(marks.length ? { marks } : {}),
});
const p = (...content: JSONContent[]): JSONContent => ({ type: 'paragraph', content });
const li = (...content: JSONContent[]): JSONContent => ({ type: 'listItem', content });
const bold: InlineMark = { type: 'bold' };
const link: InlineMark = { type: 'link', attrs: { href: 'https://example.com' } };

/** Every kind of content the mapping has to survive, with emoji before and inside most places. */
const ARTICLE: JSONContent[] = [
  { type: 'heading', attrs: { level: 2 }, content: [text('🏛️ Zirve '), text('12 Mayıs', bold)] },
  p(text('👩‍👩‍👧 Ayrıntılar bu '), text('li', link), text('nk', link, bold), text(' içinde 🇹🇷.')),
  { type: 'paragraph' },
  { type: 'blockquote', content: [p(text('“Her '), text('link', bold), text(' önemli 😀”'))] },
  {
    type: 'bulletList',
    content: [
      li(p(text('İlk 😀 madde'))),
      li(p(text('İkinci')), { type: 'orderedList', content: [li(p(text('iç 𝒳 madde')))] }),
    ],
  },
  p(
    text('önce'),
    { type: 'hardBreak' },
    text('sonra '),
    { type: 'mention', attrs: { id: 'u1', label: 'Deniz 😀' } },
    text(' son'),
  ),
  { type: 'horizontalRule' },
  {
    type: 'table',
    content: [
      {
        type: 'tableRow',
        content: [
          { type: 'tableCell', content: [p(text('bir 😀'))] },
          { type: 'tableCell', content: [p(text('iki'))] },
        ],
      },
    ],
  },
];

function rangeOf(current: Editor, value: string, occurrence = 0) {
  const documentText = getDocumentText(current.state.doc);
  let start = -1;
  for (let index = 0; index <= occurrence; index += 1) start = documentText.text.indexOf(value, start + 1);
  expect(start).toBeGreaterThanOrEqual(0);
  const range = documentText.rangeAt(start, start + value.length);
  if (!range) throw new Error(`no range for ${value}`);
  return range;
}

describe('getDocumentText', () => {
  it('reads blocks as lines, without list markers', () => {
    expect(getDocumentText(open(ARTICLE).state.doc).text).toBe(
      [
        '🏛️ Zirve 12 Mayıs',
        '👩‍👩‍👧 Ayrıntılar bu link içinde 🇹🇷.',
        '',
        '“Her link önemli 😀”',
        'İlk 😀 madde',
        'İkinci',
        'iç 𝒳 madde',
        'önce',
        'sonra @Deniz 😀 son',
        'bir 😀',
        'iki',
      ].join('\n'),
    );
  });

  it('maps every replaceable piece back to the same characters in the document', () => {
    const { doc } = open(ARTICLE).state;
    const documentText = getDocumentText(doc);
    let checked = 0;
    for (let start = 0; start < documentText.text.length; start += 1) {
      for (let end = start + 1; end <= Math.min(start + 14, documentText.text.length); end += 1) {
        const range = documentText.rangeAt(start, end);
        if (!range?.replaceable) continue;
        expect(doc.textBetween(range.from, range.to)).toBe(documentText.text.slice(start, end));
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(1000);
  });

  it('has no place for a line break between blocks or an offset outside the text', () => {
    const documentText = getDocumentText(open(ARTICLE).state.doc);
    const newline = documentText.text.indexOf('\n');
    expect(documentText.rangeAt(newline, newline + 1)).toBeNull();
    expect(documentText.rangeAt(0, documentText.text.length + 1)).toBeNull();
    expect(documentText.rangeAt(-1, 2)).toBeNull();
    expect(documentText.rangeAt(3, 3)).toBeNull();
  });

  it('points at text with inline objects or several blocks but does not offer to replace it', () => {
    const current = open(ARTICLE);
    expect(rangeOf(current, 'önce\nsonra').replaceable).toBe(false);
    expect(rangeOf(current, 'Deniz').replaceable).toBe(false);
    expect(rangeOf(current, 'Mayıs\n👩‍👩‍👧').replaceable).toBe(false);
  });

  it('knows a quotation block', () => {
    const current = open(ARTICLE);
    expect(rangeOf(current, 'link', 0).quoted).toBe(false);
    expect(rangeOf(current, 'link', 1).quoted).toBe(true);
  });

  it('reads the same after the editor closes a final table with an empty paragraph', () => {
    const current = open(ARTICLE);
    const { text: before } = getDocumentText(current.state.doc);
    const blocks = current.state.doc.childCount;
    current.view.dispatch(current.state.tr);
    expect(current.state.doc.childCount).toBe(blocks + 1);
    expect(getDocumentText(current.state.doc).text).toBe(before);
  });

  it('reads an empty document as empty text', () => {
    expect(getDocumentText(open([{ type: 'paragraph' }]).state.doc).text).toBe('');
  });
});

describe('replaceDocumentText', () => {
  it('keeps the shared formatting and is one undo step', () => {
    const current = open(ARTICLE.slice(0, 6));
    const before = current.getJSON();
    expect(replaceDocumentText(current, rangeOf(current, 'link'), 'bağlantı')).toBe(true);
    expect(getDocumentText(current.state.doc).text).toContain('👩‍👩‍👧 Ayrıntılar bu bağlantı içinde 🇹🇷.');
    const replaced = current.getJSON().content?.[1].content?.find((node) => node.text === 'bağlantı');
    expect(replaced?.marks?.map((mark) => mark.type)).toEqual(['link']);

    current.commands.undo();
    expect(current.getJSON()).toEqual(before);
  });

  it('inserts markup characters as they are', () => {
    const current = open([p(text('Bu link açık ve '), text('öbür', bold), text('.'))]);
    expect(replaceDocumentText(current, rangeOf(current, 'link'), '<b>A & B</b>')).toBe(true);
    expect(replaceDocumentText(current, rangeOf(current, 'öbür'), 'a < b')).toBe(true);
    expect(getDocumentText(current.state.doc).text).toBe('Bu <b>A & B</b> açık ve a < b.');
    expect(current.getJSON().content?.[0].content?.[0]).toEqual({ type: 'text', text: 'Bu <b>A & B</b> açık ve ' });
  });

  it('does not replace across a line break stored inside a text node', () => {
    const current = open([{ type: 'codeBlock', content: [text('bir\niki')] }]);
    expect(rangeOf(current, 'bir\niki').replaceable).toBe(false);
    expect(rangeOf(current, 'iki').replaceable).toBe(true);
  });

  it('changes nothing in a read-only editor or across inline objects', () => {
    const current = open(ARTICLE);
    const before = current.getJSON();
    expect(replaceDocumentText(current, rangeOf(current, 'Deniz'), 'x')).toBe(false);
    const range = rangeOf(current, 'link');
    current.setEditable(false);
    expect(replaceDocumentText(current, range, 'bağlantı')).toBe(false);
    expect(current.getJSON()).toEqual(before);
  });
});

describe('setDocumentTextMarks', () => {
  it('leaves a document that ends in a table as it is', () => {
    const current = open(ARTICLE);
    const before = current.getJSON();
    const range = rangeOf(current, '12 Mayıs');
    setDocumentTextMarks(current, [{ ...range, tone: 'info' }]);
    revealDocumentRange(current, range);
    setDocumentTextMarks(current, []);
    expect(current.state.selection.from).toBe(range.from);
    expect(current.getJSON()).toEqual(before);
  });

  it('shows the marks, moves them with edits and never writes them to the document', () => {
    const current = open(ARTICLE.slice(0, 6));
    const before = current.getJSON();
    const { from, to } = rangeOf(current, '12 Mayıs');
    setDocumentTextMarks(current, [{ from, to, tone: 'warning', isCurrent: true }]);
    expect(current.view.dom.querySelector('.block-editor-text-mark.is-warning.is-current')?.textContent).toBe('12 Mayıs');
    expect(current.getJSON()).toEqual(before);

    current.commands.insertContentAt(1, 'Yeni ');
    expect(textMarksPluginKey.getState(current.state)?.find()[0]).toMatchObject({ from: from + 5, to: to + 5 });

    setDocumentTextMarks(current, []);
    expect(current.view.dom.querySelector('.block-editor-text-mark')).toBeNull();
  });
});