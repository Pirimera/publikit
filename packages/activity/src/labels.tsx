import { useContext, useMemo, type ReactNode } from 'react';
import { ActivityLabelsContext, mergeActivityLabels, type ActivityLabels } from './labels-context';

export interface ActivityLabelsProviderProps {
  /** Translated strings; missing keys fall back to the provider above, then English. Pass a memoised object. */
  labels: Partial<ActivityLabels>;
  children: ReactNode;
}

/** Strings for every activity part below it. Nest one to override a few keys for a subtree. */
export function ActivityLabelsProvider({ labels, children }: ActivityLabelsProviderProps) {
  const parent = useContext(ActivityLabelsContext);
  const value = useMemo(() => mergeActivityLabels(parent, labels), [parent, labels]);
  return <ActivityLabelsContext.Provider value={value}>{children}</ActivityLabelsContext.Provider>;
}
