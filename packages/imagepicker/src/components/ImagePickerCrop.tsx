import { useCallback, useRef } from 'react';
import { Crop as CropIcon, Loader2 } from 'lucide-react';
import {
  Button,
  DialogFooter,
  ImageCropper,
  ImageCropperHandle,
  ImageCropperImage,
  ImageCropperSelection,
  ImageCropperViewport,
  type ImageCrop,
  type ImageCropperCropChangeDetails,
  type ImageCropperHandlePosition,
} from '@publikit/ui';
import { cn } from '@publikit/utils';
import { largestCenteredCrop } from '../lib/crop';
import { useImagePickerContext } from '../lib/context';
import type { ImagePickerCropProps } from '../types';

const HANDLE_CORNERS: readonly ImageCropperHandlePosition[] = ['nw', 'ne', 'se', 'sw'];

/** Crop step: area, back and apply. Apply closes the dialog when it succeeds. */
export function ImagePickerCrop({ className }: ImagePickerCropProps) {
  const picker = useImagePickerContext('ImagePickerCrop');
  const CropTitleIcon = picker.slots?.crop ?? CropIcon;
  const LoaderIcon = picker.slots?.loader ?? Loader2;
  const imageRef = useRef<HTMLImageElement>(null);
  const ratio = picker.config.aspectRatio;
  const aspect = ratio && ratio > 0 && Number.isFinite(ratio) ? ratio : undefined;
  const blocked = picker.disabled || picker.processing;

  const handleCropChange = useCallback(
    (next: Required<ImageCrop>, details: ImageCropperCropChangeDetails) => {
      const image = imageRef.current;
      if (details.reason === 'image-load' && image) {
        picker.setCrop(largestCenteredCrop(image.naturalWidth, image.naturalHeight, aspect));
        return;
      }
      picker.setCrop(next);
    },
    [picker, aspect],
  );

  if (!picker.imageSrc) return null;

  return (
    <div className={cn('flex flex-col', className)} data-slot="image-picker-crop">
      <header className="border-b border-border p-4 pe-12" data-slot="image-picker-crop-header">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <CropTitleIcon className="size-4" />
          {picker.labels.cropTitle}
        </h2>
      </header>

      <ImageCropper
        aria-label={picker.labels.cropTitle}
        src={picker.imageSrc}
        crop={picker.crop}
        onCropChange={handleCropChange}
        aspectRatio={aspect}
        shape={picker.config.shape === 'circle' ? 'circle' : 'rectangle'}
        disabled={blocked}
        className={picker.classNames.cropArea}
      >
        <ImageCropperViewport className={picker.classNames.cropViewport}>
          <ImageCropperImage
            ref={imageRef}
            onError={picker.onImageError}
            alt={picker.labels.cropPreviewAlt}
            className={picker.classNames.cropImage}
          />
          <ImageCropperSelection className={picker.classNames.cropSelection} />
          {HANDLE_CORNERS.map((corner) => (
            <ImageCropperHandle key={corner} position={corner} className={picker.classNames.cropHandle} />
          ))}
        </ImageCropperViewport>
      </ImageCropper>

      <DialogFooter className="border-t border-border p-4 sm:justify-end">
        <Button type="button" variant="outline" size="sm" onClick={picker.cancelCrop} disabled={picker.disabled}>
          {picker.labels.back}
        </Button>
        <Button
          type="button"
          size="sm"
          className="gap-2"
          disabled={blocked || !picker.crop}
          onClick={() => {
            if (!imageRef.current) return;
            void picker.applyCrop(imageRef.current).then((ok) => {
              if (ok) picker.setOpen(false);
            });
          }}
        >
          {picker.processing ? (
            <>
              <LoaderIcon className="size-4 animate-spin motion-reduce:animate-none" />
              {picker.uploading ? picker.labels.uploading : picker.labels.processing}
            </>
          ) : (
            picker.labels.apply
          )}
        </Button>
      </DialogFooter>
    </div>
  );
}
