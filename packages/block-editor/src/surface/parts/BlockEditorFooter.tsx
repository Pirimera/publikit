import { Hash, Redo2, Type, Undo2 } from 'lucide-react';
import {
  Button,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@publikit/ui';
import { useEditorI18n } from '../../i18n/useEditorI18n';
import { useBlockEditorComposer } from '../composer/BlockEditorComposerContext';

export function BlockEditorFooter() {
  const { t } = useEditorI18n();
  const {
    title,
    stats,
    canUndo,
    canRedo,
    isReadOnly,
    undo,
    redo,
  } = useBlockEditorComposer();

  return (
    <div className="flex items-center justify-between px-4 py-1.5 border-t border-border bg-muted/30 text-xs text-muted-foreground shrink-0">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1">
          <span className="text-muted-foreground">{t('chrome.footerTitleLabel')}</span>
          <span>{t('chrome.footerChars', { count: title.length })}</span>
        </div>
        <div className="flex items-center gap-1">
          <Type className="h-3 w-3" aria-hidden />
          <span>{t('chrome.footerWords', { count: stats.words })}</span>
        </div>
        <div className="flex items-center gap-1">
          <Hash className="h-3 w-3" aria-hidden />
          <span>{t('chrome.footerChars', { count: stats.characters })}</span>
        </div>
      </div>

      <div className="flex items-center gap-1">
        <Tooltip>
          <TooltipTrigger
            render={
              <Button focusableWhenDisabled
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={undo}
                disabled={!canUndo || isReadOnly}
                aria-label={t('chrome.undo')}
              >
                <Undo2 className="h-3.5 w-3.5" />
              </Button>
            }
          />
          <TooltipContent>{t('chrome.undo')}</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button focusableWhenDisabled
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={redo}
                disabled={!canRedo || isReadOnly}
                aria-label={t('chrome.redo')}
              >
                <Redo2 className="h-3.5 w-3.5" />
              </Button>
            }
          />
          <TooltipContent>{t('chrome.redo')}</TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
}
