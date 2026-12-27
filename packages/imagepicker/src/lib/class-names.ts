import { cn } from '@publikit/utils';
import type { ImagePickerClassNames } from '../types';

/**
 * Defaults for the few surfaces that stay on the shared `classNames` bag (crop + preset grid).
 * Trigger, dialog chrome and upload are styled on their parts.
 */
export const DEFAULT_IMAGE_PICKER_CLASS_NAMES: Required<ImagePickerClassNames> = {
  cropArea: 'bg-muted/40 p-4 data-[loading]:min-h-40',
  cropViewport: 'max-h-[52vh]',
  cropImage: '',
  cropSelection: '',
  cropHandle: '',
  presetGrid: 'grid grid-cols-[repeat(auto-fill,minmax(3.5rem,1fr))] gap-3 outline-none',
  presetItem:
    'relative size-14 overflow-hidden p-0.5 transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none motion-reduce:hover:scale-100 data-[shape=circle]:rounded-full data-[shape=rounded]:rounded-lg data-[selected]:ring-2 data-[selected]:ring-primary data-[selected]:ring-offset-2 data-[selected]:ring-offset-background',
  presetImage: 'size-full rounded-[inherit] object-cover',
  presetFallback: 'flex size-full items-center justify-center rounded-[inherit] bg-muted',
  presetCheckBadge: 'absolute -bottom-1 -end-1 h-4 min-w-4 rounded-full p-0',
};

export function resolveImagePickerClassNames(classNames?: ImagePickerClassNames): Required<ImagePickerClassNames> {
  if (!classNames) return DEFAULT_IMAGE_PICKER_CLASS_NAMES;
  const merged = {} as Required<ImagePickerClassNames>;
  for (const key of Object.keys(DEFAULT_IMAGE_PICKER_CLASS_NAMES) as Array<keyof ImagePickerClassNames>) {
    merged[key] = cn(DEFAULT_IMAGE_PICKER_CLASS_NAMES[key], classNames[key]);
  }
  return merged;
}
