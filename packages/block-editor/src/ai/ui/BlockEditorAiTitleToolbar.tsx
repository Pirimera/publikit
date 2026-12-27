import { useCallback, useEffect, useState, type RefObject } from 'react';
import { Sparkles } from 'lucide-react';
import { useEditorI18n } from '../../i18n/useEditorI18n';
import { cn } from '@publikit/utils';
import { useBlockEditorAi } from '../BlockEditorAiContext';
import { BlockEditorAiLoadingIcon } from './BlockEditorAiLoadingIcon';

interface BlockEditorAiTitleToolbarProps {
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  title: string;
  contentContext: string;
  disabled?: boolean;
  onApplyTitle: (nextTitle: string) => void;
}

function shouldShowTitleToolbar(textarea: HTMLTextAreaElement, titleValue: string): boolean {
  const titleEmpty = !titleValue.trim();
  const isFocused = document.activeElement === textarea;
  const hasSelection = textarea.selectionStart !== textarea.selectionEnd;

  if (titleEmpty && isFocused) {
    return true;
  }

  if (titleValue.trim() && hasSelection) {
    return true;
  }

  return false;
}

function getToolbarAnchorRect(textarea: HTMLTextAreaElement, titleValue: string): DOMRect {
  const titleEmpty = !titleValue.trim();
  const hasSelection = textarea.selectionStart !== textarea.selectionEnd;

  if (titleEmpty || !hasSelection) {
    return textarea.getBoundingClientRect();
  }

  const selection = window.getSelection();
  if (selection && selection.rangeCount > 0) {
    const rect = selection.getRangeAt(0).getBoundingClientRect();
    if (rect.width > 0 || rect.height > 0) {
      return rect;
    }
  }

  return textarea.getBoundingClientRect();
}

export function BlockEditorAiTitleToolbar({
  textareaRef,
  title,
  contentContext,
  disabled = false,
  onApplyTitle,
}: BlockEditorAiTitleToolbarProps) {
  const { t } = useEditorI18n();
  const { aiTextEnabled, fetchGenerateTitle, openTextPreview, isPending } = useBlockEditorAi();
  const [isVisible, setIsVisible] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });

  const updatePosition = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) {
      setIsVisible(false);
      return;
    }

    if (!shouldShowTitleToolbar(textarea, title)) {
      setIsVisible(false);
      return;
    }

    const rect = getToolbarAnchorRect(textarea, title);
    setPosition({
      top: rect.top - 44,
      left: rect.left + rect.width / 2,
    });
    setIsVisible(true);
  }, [textareaRef, title]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea || !aiTextEnabled || disabled) {
      setIsVisible(false);
      return;
    }

    const handleInteraction = () => {
      updatePosition();
    };

    const handleBlur = () => {
      window.setTimeout(() => {
        if (document.activeElement !== textarea) {
          setIsVisible(false);
        }
      }, 0);
    };

    textarea.addEventListener('focus', handleInteraction);
    textarea.addEventListener('select', handleInteraction);
    textarea.addEventListener('mouseup', handleInteraction);
    textarea.addEventListener('keyup', handleInteraction);
    textarea.addEventListener('input', handleInteraction);
    textarea.addEventListener('blur', handleBlur);

    return () => {
      textarea.removeEventListener('focus', handleInteraction);
      textarea.removeEventListener('select', handleInteraction);
      textarea.removeEventListener('mouseup', handleInteraction);
      textarea.removeEventListener('keyup', handleInteraction);
      textarea.removeEventListener('input', handleInteraction);
      textarea.removeEventListener('blur', handleBlur);
    };
  }, [aiTextEnabled, disabled, textareaRef, updatePosition]);

  const handleGenerateTitle = useCallback(async () => {
    const textarea = textareaRef.current;
    const selectedTitle =
      textarea && textarea.selectionStart !== textarea.selectionEnd
        ? title.slice(textarea.selectionStart, textarea.selectionEnd).trim()
        : title.trim();

    const generated = await fetchGenerateTitle(contentContext, {
      currentTitle: selectedTitle || title.trim() || undefined,
    });
    if (!generated) {
      return;
    }

    openTextPreview({
      mode: 'generate_title',
      original: title.trim() || t('ai.preview.empty'),
      proposed: generated.output,
      durationMs: generated.durationMs,
      inferenceMs: generated.inferenceMs,
      source: generated.source,
      onAccept: () => onApplyTitle(generated.output),
    });
  }, [
    contentContext,
    fetchGenerateTitle,
    onApplyTitle,
    openTextPreview,
    t,
    textareaRef,
    title,
  ]);

  if (!aiTextEnabled || disabled || !isVisible) {
    return null;
  }

  return (
    <div
      className="fixed z-50 flex items-center rounded-lg border border-border bg-popover p-1 shadow-lg animate-in fade-in-0 zoom-in-95"
      style={{
        top: `${position.top}px`,
        left: `${position.left}px`,
        transform: 'translateX(-50%)',
      }}
      onMouseDownCapture={(event) => event.preventDefault()}
    >
      <button
        type="button"
        disabled={isPending}
        onClick={() => void handleGenerateTitle()}
        className={cn(
          'flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm transition-colors',
          'text-primary hover:bg-primary/10 disabled:opacity-50',
        )}
        title={t('ai.generateTitle')}
      >
        {isPending ? (
          <BlockEditorAiLoadingIcon size="md" label={t('chrome.loading')} />
        ) : (
          <Sparkles className="h-4 w-4" />
        )}
        <span>{t('ai.generateTitle')}</span>
      </button>
    </div>
  );
}
