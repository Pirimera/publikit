import { useContext, useMemo } from 'react';
import { ImagePickerLabelsContext } from '../lib/labels';
import type { ImagePickerLabels, ResolvedImagePickerLabels } from '../types';

/** Defaults, then the nearest provider, then the argument. */
export function useImagePickerLabels(labels?: Partial<ImagePickerLabels>): ResolvedImagePickerLabels {
  const provided = useContext(ImagePickerLabelsContext);
  return useMemo(() => ({ ...provided, ...labels }) as ResolvedImagePickerLabels, [provided, labels]);
}
