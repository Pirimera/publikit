import {
  CheckCheck,
  FileEdit,
  Languages,
  ListCollapse,
  MessageSquare,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { useEditorI18n } from '../../i18n/useEditorI18n';
import { BLOCK_EDITOR_AI_TRANSLATE_TARGETS } from '../aiTextActions';
import type { BlockEditorAiTextActionMode } from '../aiTextActions';
import { BlockEditorAiLoadingIcon } from './BlockEditorAiLoadingIcon';
import { cn } from '@publikit/utils';
import { Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubTrigger, DropdownMenuSubContent, DropdownMenuTrigger, ToolbarButton } from '@publikit/ui';

export interface BlockEditorAiTextActionsMenuProps {
  /** `compact` renders a `ToolbarButton` trigger, so it must sit inside a `Toolbar`. */
  variant?: 'header' | 'compact';
  disabled?: boolean;
  isPending?: boolean;
  onAction: (mode: BlockEditorAiTextActionMode, targetLocale?: string) => void;
  onSummarize?: () => void;
  /** Called when the dropdown opens/closes — used by FloatingToolbar to stay mounted. */
  onOpenChange?: (open: boolean) => void;
  className?: string;
}

export function BlockEditorAiTextActionsMenu({
  variant = 'header',
  disabled = false,
  isPending = false,
  onAction,
  onSummarize,
  onOpenChange,
  className,
}: BlockEditorAiTextActionsMenuProps) {
  const { t } = useEditorI18n();

  const isDisabled = disabled || isPending;

  const menuItems = (
    <>
      <DropdownMenuItem disabled={isDisabled} onSelect={() => onAction('proofread')}>
        <CheckCheck className="h-4 w-4 me-2" />
        {t('ai.proofread')}
      </DropdownMenuItem>
      <DropdownMenuItem disabled={isDisabled} onSelect={() => onAction('improve_writing')}>
        <FileEdit className="h-4 w-4 me-2" />
        {t('ai.improveWriting')}
      </DropdownMenuItem>
      <DropdownMenuItem disabled={isDisabled} onSelect={() => onAction('fix_grammar')}>
        <Wand2 className="h-4 w-4 me-2" />
        {t('ai.fixGrammar')}
      </DropdownMenuItem>
      <DropdownMenuItem disabled={isDisabled} onSelect={() => onAction('simplify')}>
        <MessageSquare className="h-4 w-4 me-2" />
        {t('ai.simplifyLanguage')}
      </DropdownMenuItem>
      {onSummarize && (
        <DropdownMenuItem disabled={isDisabled} onSelect={onSummarize}>
          <ListCollapse className="h-4 w-4 me-2" />
          {t('ai.summarize')}
        </DropdownMenuItem>
      )}
      <DropdownMenuSeparator />
      <DropdownMenuSub>
        <DropdownMenuSubTrigger disabled={isDisabled}>
          <Languages className="h-4 w-4 me-2" />
          {t('ai.translate')}
        </DropdownMenuSubTrigger>
        <DropdownMenuSubContent>
          {BLOCK_EDITOR_AI_TRANSLATE_TARGETS.map((target) => (
            <DropdownMenuItem
              key={target.id}
              disabled={isDisabled}
              onSelect={() => onAction('translate', target.id)}
            >
              {t(`ai.translateTargets.${target.id}`)}
            </DropdownMenuItem>
          ))}
        </DropdownMenuSubContent>
      </DropdownMenuSub>
    </>
  );

  if (variant === 'compact') {
    return (
      <DropdownMenu modal={false} onOpenChange={onOpenChange}>
        <DropdownMenuTrigger
          render={
            <ToolbarButton
              disabled={isDisabled}
              className={cn('text-primary hover:bg-primary/10 hover:text-primary', className)}
              aria-label={t('ai.menu')}
            >
              {isPending ? (
                <BlockEditorAiLoadingIcon size="md" label={t('chrome.loading')} />
              ) : (
                <Sparkles aria-hidden />
              )}
            </ToolbarButton>
          }
        />
        <DropdownMenuContent align="start" className="w-48">
          {menuItems}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <DropdownMenu modal={false} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
            className={cn('h-7 gap-1.5 text-xs', className)}
            disabled={isDisabled}
          >
            {isPending ? (
              <BlockEditorAiLoadingIcon size="sm" label={t('chrome.loading')} />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {t('ai.menu')}
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-48">
        {menuItems}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
