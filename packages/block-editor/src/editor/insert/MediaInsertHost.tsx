import { useCallback } from 'react';
import type { Editor } from '@tiptap/react';
import { useEditorI18n } from '../../i18n/useEditorI18n';
import type { EditorPackBinding } from '../buildEditorExtensions';
import type { MediaAsset } from '../../types/config-provider';
import type { HostMediaFilter } from '../HostBridge';
import { useResolveMediaAssetUrl } from '../../host/BlockEditorRootContext';
import { sanitizeEditorUrl } from '../../lib/safeUrl';

interface MediaInsertHostProps {
  editor: Editor | null;
  writeBarrier: boolean;
  extensionPacks: EditorPackBinding[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  filterType: HostMediaFilter;
  workspaceId: string;
  MediaPicker: React.ComponentType<{
    open: boolean;
    onOpenChange: (open: boolean) => void;
    workspaceId: string;
    filterType?: HostMediaFilter;
    onSelect: (asset: MediaAsset) => void;
    title?: string;
    selectLabel?: string;
  }>;
}

export function MediaInsertHost({
  editor,
  writeBarrier,
  extensionPacks,
  open,
  onOpenChange,
  filterType,
  workspaceId,
  MediaPicker,
}: MediaInsertHostProps) {
  const { t } = useEditorI18n();
  const resolveMediaAssetUrl = useResolveMediaAssetUrl();

  const handleMediaSelect = useCallback(
    (asset: MediaAsset) => {
      if (!editor || writeBarrier) return;

      if (asset.attachmentId) {
        editor
          .chain()
          .focus()
          .setAttachmentImage({
            attachmentId: asset.attachmentId,
            alt: asset.file_name || t('chrome.imageAltFallback'),
          })
          .run();
        onOpenChange(false);
        return;
      }

      const context = { untitledLabel: t('chrome.untitledMedia') };
      for (const { pack, enabled } of extensionPacks) {
        if (enabled && pack.insertMedia?.(editor, asset, context)) {
          onOpenChange(false);
          return;
        }
      }

      const url = sanitizeEditorUrl(resolveMediaAssetUrl(asset));
      if (!url) return;

      const isImage = asset.type === 'image' || asset.mime_type?.startsWith('image/');
      const label = asset.file_name || t('chrome.untitledDocumentLabel');

      if (isImage) {
        editor
          .chain()
          .focus()
          .setImage({
            src: url,
            alt: asset.file_name || t('chrome.imageAltFallback'),
          })
          .run();
      } else {
        editor
          .chain()
          .focus()
          .insertContent({
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: label,
                marks: [{ type: 'link', attrs: { href: url, target: '_blank' } }],
              },
            ],
          })
          .run();
      }

      onOpenChange(false);
    },
    [editor, writeBarrier, extensionPacks, onOpenChange, resolveMediaAssetUrl, t],
  );

  return (
    <MediaPicker
      open={open}
      onOpenChange={onOpenChange}
      workspaceId={workspaceId}
      filterType={filterType}
      onSelect={handleMediaSelect}
      title={t('chrome.insertMediaTitle')}
      selectLabel={t('chrome.insertMediaSelect')}
    />
  );
}
