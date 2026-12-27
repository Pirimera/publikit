import { FolderKanban } from 'lucide-react';
import { cn } from '@publikit/utils';
import {
  Button,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@publikit/ui';
import { useEditorI18n } from '../../i18n/useEditorI18n';

export interface BlockEditorHeaderCollectionsToggleProps {
  open: boolean;
  onToggle: () => void;
}

/** Preset-only header action — pass into `BlockEditorHeader` `start` slot. */
export function BlockEditorHeaderCollectionsToggle({
  open,
  onToggle,
}: BlockEditorHeaderCollectionsToggleProps) {
  const { t } = useEditorI18n();

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className={cn('h-6 w-6', open && 'bg-muted')}
            onClick={onToggle}
            aria-label={t('chrome.toggleCollections')}
            aria-pressed={open}
          >
            <FolderKanban className="h-4 w-4" />
          </Button>
        }
      />
      <TooltipContent>{t('chrome.toggleCollections')}</TooltipContent>
    </Tooltip>
  );
}
