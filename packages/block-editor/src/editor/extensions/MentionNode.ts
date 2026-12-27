import Mention from '@tiptap/extension-mention';

/**
 * Schema-only mention: `<span data-type="mention" data-id data-label>@label</span>`. Typing `@`
 * is handled by the ui-sdk trigger menu (`MentionMenu`), so TipTap's suggestion plugin stays off.
 */
export const MentionNode = Mention.extend({
  addProseMirrorPlugins() {
    return [];
  },

  /** Plain `@Name` in Markdown; the member id stays in the document JSON. */
  renderMarkdown: (node) => `@${String(node.attrs?.label ?? node.attrs?.id ?? '')}`,
}).configure({
  HTMLAttributes: { class: 'editor-mention' },
});
