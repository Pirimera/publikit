import { AlertCircle } from 'lucide-react';
import { Button } from '@publikit/ui';
import { useEditorI18n } from '../../i18n/useEditorI18n';
import { useBlockEditorSession } from '../../session';

export function BlockEditorRecoveryBanner() {
  const { t } = useEditorI18n();
  const { hasRecoveryData, restoreFromRecovery, discardRecovery } = useBlockEditorSession();

  if (!hasRecoveryData) return null;

  return (
    <div className="flex items-center justify-center gap-2 border-b border-warning/50 bg-warning/10 px-4 py-2">
      <AlertCircle className="h-3.5 w-3.5 shrink-0 text-foreground" />
      <span className="text-xs text-foreground">
        {t('chrome.recovery.unsavedFound', { defaultValue: 'Unsaved changes found' })}
      </span>
      <div className="ms-1 flex gap-1">
        <Button variant="ghost" size="compact" onClick={discardRecovery}>
          {t('chrome.recovery.discard', { defaultValue: 'Discard' })}
        </Button>
        <Button size="compact" onClick={restoreFromRecovery}>
          {t('chrome.recovery.restore', { defaultValue: 'Restore' })}
        </Button>
      </div>
    </div>
  );
}
