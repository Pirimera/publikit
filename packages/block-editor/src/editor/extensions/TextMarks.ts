import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

/** A place a host tool points at. Shown as a decoration, never stored in the document. */
export interface TextMark {
  from: number;
  to: number;
  /** `warning`: needs a decision. `info`: a suggestion. */
  tone: 'warning' | 'info';
  isCurrent?: boolean;
}

/** Set the transaction meta to the full list of marks; an edit moves them with the text. */
export const textMarksPluginKey = new PluginKey<DecorationSet>('blockEditorTextMarks');

export function textMarkClassName({ tone, isCurrent }: Pick<TextMark, 'tone' | 'isCurrent'>): string {
  return `block-editor-text-mark is-${tone}${isCurrent ? ' is-current' : ''}`;
}

export const TextMarks = Extension.create({
  name: 'textMarks',

  addProseMirrorPlugins() {
    return [
      new Plugin<DecorationSet>({
        key: textMarksPluginKey,
        state: {
          init: () => DecorationSet.empty,
          apply(tr, current) {
            const marks = tr.getMeta(textMarksPluginKey) as readonly TextMark[] | undefined;
            if (marks) {
              return DecorationSet.create(
                tr.doc,
                marks.map((mark) =>
                  Decoration.inline(mark.from, mark.to, { class: textMarkClassName(mark) }),
                ),
              );
            }
            return tr.docChanged ? current.map(tr.mapping, tr.doc) : current;
          },
        },
        props: {
          decorations: (state) => textMarksPluginKey.getState(state),
        },
      }),
    ];
  },
});