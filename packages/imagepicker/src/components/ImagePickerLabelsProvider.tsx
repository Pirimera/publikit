import { useContext, useMemo, type ReactNode } from 'react';
import { ImagePickerLabelsContext } from '../lib/labels';
import type { ImagePickerLabels, ResolvedImagePickerLabels } from '../types';

export type ImagePickerLabelsProviderProps = {
  labels?: Partial<ImagePickerLabels>;
  children: ReactNode;
};

/** Translated defaults for every image picker below; a picker's own `labels` still wins. */
export function ImagePickerLabelsProvider({ labels, children }: ImagePickerLabelsProviderProps) {
  const inherited = useContext(ImagePickerLabelsContext);
  const value = useMemo(
    () => ({ ...inherited, ...labels }) as ResolvedImagePickerLabels,
    [inherited, labels],
  );
  return <ImagePickerLabelsContext.Provider value={value}>{children}</ImagePickerLabelsContext.Provider>;
}
