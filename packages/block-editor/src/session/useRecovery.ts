/**
 * Crash-recovery prompt state for one entity session.
 */

import { useCallback } from 'react';
import { useEditorI18n } from '../i18n/useEditorI18n';
import { useDraftState } from '@publikit/hooks';
import { toast } from '@publikit/ui/toast';
import {
  clearRecoveryData,
  hasUnsavedChanges,
  loadRecoveryData,
} from '../lib/storage';
import type { EditorEntity } from '../types';

export interface UseRecoveryOptions {
  entityId: string | undefined;
  /** Body version of the server copy; see `hasUnsavedChanges`. */
  serverVersion?: string;
  /** Apply restored title/content onto the working entity and arm autosave. */
  applyRestore: (restored: Pick<EditorEntity, 'title' | 'content'>) => void;
}

export function useRecovery({
  entityId,
  serverVersion,
  applyRestore,
}: UseRecoveryOptions) {
  const { t } = useEditorI18n();
  const {
    value: hasRecoveryData,
    setValue: setHasRecoveryData,
  } = useDraftState(false, entityId ?? null);
  const {
    value: recoveryPromptShown,
    setValue: setRecoveryPromptShown,
  } = useDraftState(false, entityId ?? null);

  const checkRecovery = useCallback(
    (serverContent: string, serverTitle: string) => {
      if (!entityId || recoveryPromptShown) return;
      if (hasUnsavedChanges(entityId, serverContent, serverVersion, serverTitle)) {
        setHasRecoveryData(true);
      }
    },
    [entityId, recoveryPromptShown, serverVersion, setHasRecoveryData],
  );

  const restoreFromRecovery = useCallback(() => {
    if (!entityId) return;
    const recovery = loadRecoveryData(entityId);
    if (!recovery) return;
    applyRestore({ title: recovery.title, content: recovery.content });
    setHasRecoveryData(false);
    setRecoveryPromptShown(true);
    toast.success(t('chrome.toasts.restored'));
  }, [applyRestore, entityId, setHasRecoveryData, setRecoveryPromptShown, t]);

  const discardRecovery = useCallback(() => {
    if (!entityId) return;
    clearRecoveryData(entityId);
    setHasRecoveryData(false);
    setRecoveryPromptShown(true);
  }, [entityId, setHasRecoveryData, setRecoveryPromptShown]);

  return {
    hasRecoveryData,
    checkRecovery,
    restoreFromRecovery,
    discardRecovery,
  };
}
