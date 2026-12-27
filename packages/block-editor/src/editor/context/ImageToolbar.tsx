import { useState } from 'react';
import type { Editor } from '@tiptap/react';
import { useEditorState } from '@tiptap/react';
import { Captions, Image as ImageIcon, Text, Trash2, type LucideIcon } from 'lucide-react';
import { Toggle, ToolbarSeparator, Tooltip, TooltipContent, TooltipTrigger } from '@publikit/ui';
import { useEditorI18n } from '../../i18n/useEditorI18n';
import { BlockEditorAiImageAction } from '../../ai/ui/BlockEditorAiImageAction';
import { TextInputDialog } from '../dialogs/TextInputDialog';
import { IMAGE_SIZES, isImageSize, type ImageSize } from '../extensions/AttachmentImage';
import { ContextToolbar, ContextToolbarAction } from './ContextToolbar';

const isImageSelected = (editor: Editor) => editor.isActive('image');
const findImage = (editor: Editor) => {
  const dom = editor.view.nodeDOM(editor.state.selection.from);
  return dom instanceof Element ? dom : null;
};

const SIZE_ICON_SCALE: Record<ImageSize, string> = {
  small: 'size-3',
  medium: 'size-3.5',
  full: 'size-4',
};

type ImageField = 'alt' | 'caption';

/** Alt text, caption and width of the selected image. */
export function ImageToolbar({ editor }: { editor: Editor }) {
  const { t } = useEditorI18n();
  const [editing, setEditing] = useState<ImageField | null>(null);
  const attrs = useEditorState({
    editor,
    selector: ({ editor: ed }) => {
      if (!ed || ed.isDestroyed || !ed.isActive('image')) return { alt: '', caption: '', size: 'full' as ImageSize };
      const { alt, caption, size } = ed.getAttributes('image');
      return {
        alt: typeof alt === 'string' ? alt : '',
        caption: typeof caption === 'string' ? caption : '',
        size: isImageSize(size) ? size : ('full' as ImageSize),
      };
    },
  });

  const fieldText: Record<ImageField, { icon: LucideIcon; title: string; description: string }> = {
    alt: { icon: Text, title: t('chrome.image.altText'), description: t('chrome.image.altTextDescription') },
    caption: { icon: Captions, title: t('chrome.image.caption'), description: t('chrome.image.captionDescription') },
  };

  return (
    <>
      <ContextToolbar
        editor={editor}
        pluginKey="imageToolbar"
        label={t('chrome.image.label')}
        isActive={isImageSelected}
        findAnchor={findImage}
      >
        <BlockEditorAiImageAction editor={editor} />
        {(['alt', 'caption'] as const).map((field) => (
          <ContextToolbarAction
            key={field}
            icon={fieldText[field].icon}
            label={fieldText[field].title}
            onAction={() => setEditing(field)}
          />
        ))}
        <ToolbarSeparator />
        {IMAGE_SIZES.map((size) => (
          <Tooltip key={size}>
            <TooltipTrigger
              render={
                <Toggle
                  size="sm"
                  className="text-muted-foreground data-[pressed]:bg-accent data-[pressed]:text-accent-foreground"
                  pressed={attrs.size === size}
                  onPressedChange={() => editor.chain().focus().updateImage({ size }).run()}
                >
                  <ImageIcon aria-hidden className={SIZE_ICON_SCALE[size]} />
                </Toggle>
              }
            />
            <TooltipContent>{t(`chrome.image.size.${size}`)}</TooltipContent>
          </Tooltip>
        ))}
        <ToolbarSeparator />
        <ContextToolbarAction
          icon={Trash2}
          label={t('chrome.image.delete')}
          onAction={() => editor.chain().focus().deleteSelection().run()}
          destructive
        />
      </ContextToolbar>

      <TextInputDialog
        open={editing !== null}
        title={editing ? fieldText[editing].title : ''}
        description={editing ? fieldText[editing].description : ''}
        inputLabel={editing ? fieldText[editing].title : ''}
        initialValue={editing ? attrs[editing] : ''}
        applyLabel={t('chrome.save')}
        onCancel={() => setEditing(null)}
        onApply={(value) => {
          if (editing) editor.chain().focus().updateImage({ [editing]: value }).run();
          setEditing(null);
        }}
      />
    </>
  );
}
