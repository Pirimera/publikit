import { Plus } from 'lucide-react';
import {
  Button,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@publikit/ui';
import { useEditorI18n } from '../../i18n/useEditorI18n';

export interface BlockEditorHeaderAddNewProps {
  onAddNew: () => void;
}

/** Preset-only header action — pass into `BlockEditorHeader` `end` slot. */
export function BlockEditorHeaderAddNew({ onAddNew }: BlockEditorHeaderAddNewProps) {
  const { t } = useEditorI18n();

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={onAddNew}
            aria-label={t('chrome.addNew')}
          >
            <Plus className="h-4 w-4" />
          </Button>
        }
      />
      <TooltipContent>{t('chrome.addNew')}</TooltipContent>
    </Tooltip>
  );
}
