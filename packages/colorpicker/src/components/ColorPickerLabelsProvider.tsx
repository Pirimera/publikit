import { useContext, useMemo, type ReactNode } from 'react';
import { ColorPickerLabelsContext } from '../lib/labels-context';
import type { ColorPickerLabels } from '../types';

export interface ColorPickerLabelsProviderProps {
  labels: Partial<ColorPickerLabels>;
  children: ReactNode;
}

/**
 * Translated defaults for every color component below it. Mount it once near the app root;
 * a component's own `labels` prop still wins. Keep `labels` stable (memoise it on the language).
 */
export function ColorPickerLabelsProvider({ labels, children }: ColorPickerLabelsProviderProps) {
  const inherited = useContext(ColorPickerLabelsContext);
  const value = useMemo(() => ({ ...inherited, ...labels }), [inherited, labels]);
  return <ColorPickerLabelsContext.Provider value={value}>{children}</ColorPickerLabelsContext.Provider>;
}
