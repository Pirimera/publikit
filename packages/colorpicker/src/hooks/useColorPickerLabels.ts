import { useContext, useMemo } from 'react';
import { ColorPickerLabelsContext } from '../lib/labels-context';
import type { ColorPickerLabels } from '../types';

/**
 * The strings a color component shows: the English defaults, then the nearest
 * `ColorPickerLabelsProvider`, then the component's own `labels` prop.
 */
export function useColorPickerLabels(labels?: Partial<ColorPickerLabels>): ColorPickerLabels {
  const inherited = useContext(ColorPickerLabelsContext);
  return useMemo(() => (labels ? { ...inherited, ...labels } : inherited), [inherited, labels]);
}
