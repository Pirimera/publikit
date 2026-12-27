import type { Editor } from '@tiptap/core';
import type { Mark } from '@tiptap/pm/model';

/**
 * Collect marks common to every text node in [from, to].
 * Used so AI rewrites keep bold/italic/link etc. on accept.
 */
export function collectCommonMarks(editor: Editor, from: number, to: number): Mark[] {
  let marks: Mark[] | null = null;

  editor.state.doc.nodesBetween(from, to, (node) => {
    if (!node.isText) return;
    if (marks === null) {
      marks = [...node.marks];
      return;
    }
    marks = marks.filter((mark) => node.marks.some((candidate) => candidate.eq(mark)));
  });

  return marks ?? [];
}

/** Replace a range with plain text while re-applying marks shared across the range. */
export function replaceTextPreservingMarks(
  editor: Editor,
  from: number,
  to: number,
  text: string,
): void {
  const marks = collectCommonMarks(editor, from, to);
  const content =
    marks.length > 0
      ? {
          type: 'text' as const,
          text,
          marks: marks.map((mark) => ({
            type: mark.type.name,
            attrs: mark.attrs,
          })),
        }
      : text;

  editor.chain().focus().insertContentAt({ from, to }, content).run();
}
