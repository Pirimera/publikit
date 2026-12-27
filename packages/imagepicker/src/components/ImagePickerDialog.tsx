import type { ImagePickerFeatures, ImagePickerProps } from '../types';
import { ImagePicker } from './ImagePicker';
import { ImagePickerContent } from './ImagePickerContent';

export type ImagePickerDialogProps = Omit<
  Extract<ImagePickerProps, { mode?: 'edit' }>,
  'children' | 'mode' | 'value'
> & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value?: string | null;
  title?: string;
  features?: ImagePickerFeatures;
};

/**
 * Trigger-less image picker dialog for controlled flows (e.g. carousel add-image).
 * Same as `<ImagePicker open onOpenChange><ImagePickerContent /></ImagePicker>`.
 */
export function ImagePickerDialog({ title, value = null, ...props }: ImagePickerDialogProps) {
  return (
    <ImagePicker {...props} value={value}>
      <ImagePickerContent title={title} />
    </ImagePicker>
  );
}
