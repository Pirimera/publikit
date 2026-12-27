import { useState } from 'react';
import type { Editor } from '@tiptap/react';
import { useEditorState } from '@tiptap/react';
import { Copy, ExternalLink, Pencil, Unlink } from 'lucide-react';
import { ToolbarButton, ToolbarSeparator } from '@publikit/ui';
import { useEditorI18n } from '../../i18n/useEditorI18n';
import { sanitizeEditorUrl } from '../../lib/safeUrl';
import { TextInputDialog } from '../dialogs/TextInputDialog';
import { closestAtSelection } from './closestAtSelection';
import { ContextToolbar, ContextToolbarAction } from './ContextToolbar';

/** Caret (not a range: that gets the formatting toolbar) inside a link. */
const isCaretInLink = (editor: Editor) => editor.state.selection.empty && editor.isActive('link');
const findLink = (editor: Editor) => closestAtSelection(editor, 'a[href]');

/** Open, edit, copy or remove the link at the caret. */
export function LinkToolbar({ editor }: { editor: Editor }) {
  const { t } = useEditorI18n();
  const [editing, setEditing] = useState(false);
  const href = useEditorState({
    editor,
    selector: ({ editor: ed }) => {
      if (!ed || ed.isDestroyed || !ed.isActive('link')) return '';
      const value = ed.getAttributes('link').href;
      return typeof value === 'string' ? value : '';
    },
  });
  const safeHref = sanitizeEditorUrl(href);

  return (
    <>
      <ContextToolbar
        editor={editor}
        pluginKey="linkToolbar"
        label={t('chrome.link.label')}
        isActive={isCaretInLink}
        findAnchor={findLink}
        placement="bottom-start"
      >
        {safeHref ? (
          <ToolbarButton
            render={<a href={safeHref} target="_blank" rel="noopener noreferrer" />}
            className="max-w-64 gap-1.5 px-2 text-xs text-foreground"
            aria-label={t('chrome.link.open', { url: safeHref })}
          >
            <ExternalLink aria-hidden className="size-3.5" />
            <span className="truncate [direction:ltr]">{safeHref}</span>
          </ToolbarButton>
        ) : null}
        <ToolbarSeparator />
        <ContextToolbarAction icon={Pencil} label={t('chrome.link.edit')} onAction={() => setEditing(true)} />
        <ContextToolbarAction
          icon={Copy}
          label={t('chrome.link.copy')}
          disabled={!safeHref}
          onAction={() => {
            if (safeHref) void navigator.clipboard.writeText(safeHref);
          }}
        />
        <ContextToolbarAction
          icon={Unlink}
          label={t('chrome.link.remove')}
          onAction={() => editor.chain().focus().extendMarkRange('link').unsetLink().run()}
          destructive
        />
      </ContextToolbar>

      <TextInputDialog
        open={editing}
        title={t('chrome.linkDialogTitle')}
        description={t('chrome.linkDialogDescription')}
        inputLabel={t('chrome.linkDialogUrlLabel')}
        inputType="url"
        initialValue={href}
        allowEmptyRemove
        onCancel={() => setEditing(false)}
        onRemove={() => {
          editor.chain().focus().extendMarkRange('link').unsetLink().run();
          setEditing(false);
        }}
        onApply={(raw) => {
          const url = sanitizeEditorUrl(raw);
          if (url) editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
          setEditing(false);
        }}
      />
    </>
  );
}
