import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { looksLikeMarkdown } from '../../lib/looksLikeMarkdown';

/**
 * Pasted plain-text Markdown (a `.md` file, a chat assistant's copy button) becomes blocks.
 * Rich clipboards keep TipTap's HTML handling, and code blocks take the text as typed.
 * Needs the `Markdown` extension.
 */
export const MarkdownPaste = Extension.create({
  name: 'markdownPaste',

  addProseMirrorPlugins() {
    const { editor } = this;
    return [
      new Plugin({
        key: new PluginKey('markdownPaste'),
        props: {
          handlePaste: (view, event) => {
            const data = event.clipboardData;
            if (!data || data.types.includes('text/html') || !editor.markdown) return false;
            if (view.state.selection.$from.parent.type.spec.code) return false;
            const text = data.getData('text/plain');
            if (!looksLikeMarkdown(text)) return false;
            return editor.commands.insertContent(text, { contentType: 'markdown' });
          },
        },
      }),
    ];
  },
});
