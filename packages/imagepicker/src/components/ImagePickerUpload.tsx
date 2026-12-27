import { Upload } from 'lucide-react';
import { Button, FileInputDropzone, FileInputTrigger, FilePicker } from '@publikit/ui';
import { cn } from '@publikit/utils';
import { IMAGE_PICKER_CONSTANTS } from '../lib/constants';
import { useImagePickerContext } from '../lib/context';
import type { ImagePickerUploadProps } from '../types';

/**
 * Dropzone and choose-file button. Type and size checks come from `FilePicker`;
 * a valid file opens the crop step.
 */
export function ImagePickerUpload({ className }: ImagePickerUploadProps) {
  const picker = useImagePickerContext('ImagePickerUpload');
  const UploadIcon = picker.slots?.upload ?? Upload;

  if (picker.cropMode) return null;

  return (
    <div className={cn('w-full', className)} data-slot="image-picker-upload">
      <FilePicker
        accept={[...IMAGE_PICKER_CONSTANTS.ACCEPTED_TYPES]}
        maxFiles={1}
        maxSize={IMAGE_PICKER_CONSTANTS.MAX_FILE_SIZE_BYTES}
        disabled={picker.disabled || picker.processing}
        onSelect={(files) => {
          const file = files[0];
          if (file) picker.onSelectFile(file);
        }}
        onReject={(rejected) => {
          const reasons = rejected.flatMap((entry) => entry.reasons);
          picker.onRejectFiles(reasons);
        }}
      >
        <FileInputDropzone className="gap-4 p-8">
          <div className="rounded-full bg-muted p-3 text-muted-foreground" data-slot="image-picker-upload-icon">
            <UploadIcon className="size-6" />
          </div>
          <div className="space-y-1 text-sm">
            <p className="font-medium text-foreground">{picker.labels.uploadLabel}</p>
            <p className="text-xs text-muted-foreground">{picker.labels.uploadHint}</p>
            <p className="text-xs text-muted-foreground">{picker.labels.dropHint}</p>
          </div>
          <FileInputTrigger render={<Button type="button" variant="outline" size="sm" />}>
            {picker.labels.chooseFile}
          </FileInputTrigger>
        </FileInputDropzone>
      </FilePicker>
    </div>
  );
}
