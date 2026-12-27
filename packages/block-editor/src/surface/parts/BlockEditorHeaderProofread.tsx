import { SpellCheck2 } from 'lucide-react';
import { Button, Tooltip, TooltipContent, TooltipTrigger } from '@publikit/ui';
import { useEditorI18n } from '../../i18n/useEditorI18n';
import { useBlockEditorComposer } from '../composer/BlockEditorComposerContext';

/** Header action that opens the host's proofread panel in the sidebar. */
export function BlockEditorHeaderProofread() {
  const { t } = useEditorI18n();
  const { openSidebarTab } = useBlockEditorComposer();

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={() => openSidebarTab('proofread')}
            aria-label={t('sidebar.proofread')}
          >
            <SpellCheck2 className="h-4 w-4" />
          </Button>
        }
      />
      <TooltipContent>{t('sidebar.proofread')}</TooltipContent>
    </Tooltip>
  );
}