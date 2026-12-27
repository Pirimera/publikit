/**
 * Plain text of a document with a way back to document positions, for host tools
 * that check the text outside the editor and point at places in it.
 */

import type { Editor } from '@tiptap/core';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { TextSelection, type Transaction } from '@tiptap/pm/state';
import { textMarksPluginKey, type TextMark } from '../editor/extensions/TextMarks';
import { collectCommonMarks } from './replaceTextPreservingMarks';

export interface DocumentTextRange {
  from: number;
  to: number;
  /** One run of text inside one block: no line break, mention or other inline object. */
  replaceable: boolean;
  /** Inside a quotation block. */
  quoted: boolean;
}

export interface DocumentText {
  /**
   * Text blocks joined by a newline. Empty blocks at the end are left out: the editor adds
   * one after a closing table or image by itself, which is not a change of the text.
   */
  text: string;
  /**
   * Document range of `[start, end)`, counted in UTF-16 units of `text`. Null when an
   * end falls outside the text or on the newline between two blocks.
   */
  rangeAt: (start: number, end: number) => DocumentTextRange | null;
}

interface Segment {
  /** Offset in the plain text. */
  start: number;
  end: number;
  /** Document position of the segment. */
  pos: number;
  /** Document size; differs from the text length for inline objects. */
  size: number;
  isText: boolean;
}

/** What an inline object reads as. A line break and a mention read as they look. */
function inlineObjectText(node: ProseMirrorNode): string {
  switch (node.type.name) {
    case 'hardBreak':
      return '\n';
    case 'mention':
      return `@${String(node.attrs.label ?? node.attrs.id ?? '')}`;
    default:
      return ' ';
  }
}

function isInsideQuote(doc: ProseMirrorNode, pos: number): boolean {
  const resolved = doc.resolve(pos);
  for (let depth = resolved.depth; depth > 0; depth -= 1) {
    if (resolved.node(depth).type.name === 'blockquote') return true;
  }
  return false;
}

export function getDocumentText(doc: ProseMirrorNode): DocumentText {
  const segments: Segment[] = [];
  let text = '';
  let hasBlock = false;
  let pendingBreaks = 0;

  doc.descendants((block, blockPos) => {
    if (!block.isTextblock) return true;
    if (hasBlock) pendingBreaks += 1;
    hasBlock = true;
    block.descendants((node, offset) => {
      if (!node.isText && !node.isLeaf) return true;
      text += '\n'.repeat(pendingBreaks);
      pendingBreaks = 0;
      const value = node.isText ? (node.text ?? '') : inlineObjectText(node);
      segments.push({
        start: text.length,
        end: text.length + value.length,
        pos: blockPos + 1 + offset,
        size: node.nodeSize,
        isText: node.isText,
      });
      text += value;
      return false;
    });
    return false;
  });

  const segmentAt = (offset: number): number => {
    let low = 0;
    let high = segments.length - 1;
    while (low <= high) {
      const middle = (low + high) >> 1;
      const segment = segments[middle];
      if (offset < segment.start) high = middle - 1;
      else if (offset >= segment.end) low = middle + 1;
      else return middle;
    }
    return -1;
  };

  return {
    text,
    rangeAt(start, end) {
      if (start < 0 || end <= start) return null;
      const firstIndex = segmentAt(start);
      const lastIndex = segmentAt(end - 1);
      if (firstIndex < 0 || lastIndex < 0) return null;
      const first = segments[firstIndex];
      const last = segments[lastIndex];
      // Part of an inline object stands for the whole object.
      const from = first.isText ? first.pos + (start - first.start) : first.pos;
      const to = last.isText ? last.pos + (end - last.start) : last.pos + last.size;
      return {
        from,
        to,
        replaceable:
          to - from === end - start &&
          // A text node can hold a line break itself, e.g. in a code block.
          !text.slice(start, end).includes('\n') &&
          segments.slice(firstIndex, lastIndex + 1).every((segment) => segment.isText) &&
          doc.resolve(from).sameParent(doc.resolve(to)),
        quoted: isInsideQuote(doc, from) || isInsideQuote(doc, to),
      };
    },
  };
}

/**
 * Pointing at text must not change it. Any other transaction lets the editor add its empty
 * closing paragraph, and the host would then save a document nobody edited.
 */
function withoutEdits(tr: Transaction): Transaction {
  return tr.setMeta('skipTrailingNode', true);
}

/** Show `marks` in the document instead of the current ones. Nothing is stored. */
export function setDocumentTextMarks(editor: Editor, marks: readonly TextMark[]): void {
  if (editor.isDestroyed) return;
  if (!marks.length && !textMarksPluginKey.getState(editor.state)?.find().length) return;
  editor.view.dispatch(withoutEdits(editor.state.tr).setMeta(textMarksPluginKey, marks));
}

/** Put the caret at a range and scroll it into view. */
export function revealDocumentRange(editor: Editor, range: Pick<DocumentTextRange, 'from'>): void {
  if (editor.isDestroyed) return;
  const { state, view } = editor;
  view.dispatch(
    withoutEdits(state.tr).setSelection(TextSelection.near(state.doc.resolve(range.from))),
  );
  view.focus();
  const { node } = view.domAtPos(range.from);
  const element = node instanceof Element ? node : node.parentElement;
  element?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
}

/**
 * Replace a run of text as an ordinary edit: it keeps the formatting, can be undone and
 * is saved like typing. Returns false when the range cannot be replaced safely.
 */
export function replaceDocumentText(editor: Editor, range: DocumentTextRange, text: string): boolean {
  if (editor.isDestroyed || !editor.isEditable || !range.replaceable || !text) return false;
  // A text node, not a string: the editor would read a string as HTML.
  const marks = collectCommonMarks(editor, range.from, range.to).map((mark) => mark.toJSON());
  return editor.chain().focus().insertContentAt(range, { type: 'text', text, marks }).run();
}