import type { Editor } from '@tiptap/react';
import { Sparkles } from 'lucide-react';
import { ToolbarButton, ToolbarSeparator, Tooltip, TooltipContent, TooltipTrigger } from '@publikit/ui';
import { toast } from '@publikit/ui/toast';
import { useEditorI18n } from '../../i18n/useEditorI18n';
import { useBlockEditorAi } from '../BlockEditorAiContext';
import { BlockEditorAiLoadingIcon } from './BlockEditorAiLoadingIcon';

/** The selected image's display URL: its `src`, or the URL a stored image (`attachmentId`) resolved to. */
function selectedImageUrl(editor: Editor): string | null {
  if (!editor.isActive('image')) return null;
  const src = editor.getAttributes('image').src;
  if (typeof src === 'string' && src.trim()) return src.trim();
  const dom = editor.view.nodeDOM(editor.state.selection.from);
  const img = dom instanceof HTMLImageElement ? dom : dom instanceof Element ? dom.querySelector('img') : null;
  return img?.currentSrc || img?.src || null;
}

/** "Describe with AI" in the image toolbar: fills empty alt text and title from vision analysis. */
export function BlockEditorAiImageAction({ editor }: { editor: Editor }) {
  const { t } = useEditorI18n();
  const { aiVisionEnabled, isPending, analyzeImage } = useBlockEditorAi();

  if (!aiVisionEnabled) {
    return null;
  }

  const handleAnalyze = async () => {
    const imageUrl = selectedImageUrl(editor);
    if (!imageUrl) {
      toast(t('ai.warnings.imageNotLoaded'));
      return;
    }

    const analysis = await analyzeImage(imageUrl);
    if (!analysis?.altText) {
      return;
    }

    const attrs = editor.getAttributes('image');
    const updates: Record<string, string> = {};
    const currentAlt = typeof attrs.alt === 'string' ? attrs.alt.trim() : '';
    const currentTitle = typeof attrs.title === 'string' ? attrs.title.trim() : '';

    if (!currentAlt) {
      updates.alt = analysis.altText;
    }
    if (!currentTitle) {
      updates.title = analysis.titleText || analysis.altText;
    }

    if (Object.keys(updates).length === 0) {
      toast(t('ai.warnings.imageMetadataExists'));
      return;
    }

    editor.chain().focus().updateAttributes('image', updates).run();
    toast.success(t('ai.success.imageMetadataApplied'));
  };

  const label = isPending ? t('ai.analyzingImage') : t('ai.analyzeImage');

  return (
    <>
      <Tooltip>
        <TooltipTrigger
          render={
            <ToolbarButton
              disabled={isPending}
              onClick={() => void handleAnalyze()}
              className="text-primary hover:bg-primary/10 hover:text-primary"
            >
              {isPending ? <BlockEditorAiLoadingIcon size="sm" label={t('chrome.loading')} /> : <Sparkles aria-hidden />}
            </ToolbarButton>
          }
        />
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
      <ToolbarSeparator />
    </>
  );
}
