import { useEffect, useState } from 'react';
import type { ImagePickerData } from '../types';

/** Own an onboarding preview for the lifetime of its form, including steps without a picker. */
export function useImagePickerData() {
  const [value, setValue] = useState<ImagePickerData | null>(null);
  const url = value?.type === 'custom' ? value.url : undefined;
  useEffect(() => {
    if (!url?.startsWith('blob:')) return;
    return () => URL.revokeObjectURL(url);
  }, [url]);
  return [value, setValue] as const;
}
