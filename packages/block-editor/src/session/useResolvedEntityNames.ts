import { useMemo } from 'react';
import { useEditorI18n } from '../i18n/useEditorI18n';
import { resolveLocalizedName } from '../lib/localizedName';
import type { EditorEntity } from '../types';

/** Always-present keys, so spreading them over an entity replaces every map. */
export interface ResolvedEntityNames {
  authorName: string | undefined;
  lockedByName: string | undefined;
  channelName: string | undefined;
  workflowStageName: string | undefined;
}

/** The entity's display names in the editor's UI language. */
export function useResolvedEntityNames(entity: EditorEntity | null | undefined): ResolvedEntityNames {
  const { i18n } = useEditorI18n();
  const language = i18n.language;
  const authorName = entity?.authorName;
  const lockedByName = entity?.lockedByName;
  const channelName = entity?.channelName;
  const workflowStageName = entity?.workflowStageName;

  return useMemo(
    () => ({
      authorName: resolveLocalizedName(authorName, language),
      lockedByName: resolveLocalizedName(lockedByName, language),
      channelName: resolveLocalizedName(channelName, language),
      workflowStageName: resolveLocalizedName(workflowStageName, language),
    }),
    [authorName, lockedByName, channelName, workflowStageName, language],
  );
}
