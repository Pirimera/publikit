import type { Editor } from '@tiptap/react';
import type { MutableRefObject } from 'react';
import { useEditorI18n } from '../../i18n/useEditorI18n';
import { TextInputDialog } from '../dialogs/TextInputDialog';
import { sanitizeEditorUrl } from '../../lib/safeUrl';

interface EmbedInsertHostProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  embedEditorRef: MutableRefObject<Editor | null>;
}

export function EmbedInsertHost({ open, onOpenChange, embedEditorRef }: EmbedInsertHostProps) {
  const { t } = useEditorI18n();

  return (
    <TextInputDialog
      open={open}
      title={t('chrome.embedDialogTitle')}
      description={t('chrome.embedDialogDescription')}
      inputLabel={t('chrome.linkDialogUrlLabel')}
      inputType="url"
      applyLabel={t('chrome.embedDialogApply')}
      onCancel={() => {
        onOpenChange(false);
        embedEditorRef.current = null;
      }}
      onApply={(raw) => {
        const url = sanitizeEditorUrl(raw);
        const target = embedEditorRef.current;
        onOpenChange(false);
        embedEditorRef.current = null;
        if (!url || !target) return;
        target
          .chain()
          .focus()
          .insertContent({
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: url,
                marks: [{ type: 'link', attrs: { href: url, target: '_blank' } }],
              },
            ],
          })
          .run();
      }}
    />
  );
}
