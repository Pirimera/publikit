import { Lock } from 'lucide-react';
import { useEditorI18n } from '../../i18n/useEditorI18n';

export interface ReadOnlyNoticeProps {
  lockedByName?: string | null;
}

export function ReadOnlyNotice({ lockedByName }: ReadOnlyNoticeProps) {
  const { t } = useEditorI18n();
  const name = lockedByName || t('chrome.anotherUser');

  return (
    <div
      role="status"
      className="px-4 py-2 bg-warning/10 border-b border-warning/20 text-foreground text-sm flex items-center gap-2"
    >
      <Lock className="h-4 w-4 shrink-0" aria-hidden />
      {/* Whole sentences per locale: word order differs, so the name is interpolated, not glued on. */}
      <span>
        {t('chrome.readOnlyEditedBy', { name })} {t('chrome.readOnlyHint')}
      </span>
    </div>
  );
}
