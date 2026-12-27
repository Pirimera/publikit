import { Camera } from 'lucide-react';
import { Button } from '@publikit/ui';
import { cn } from '@publikit/utils';
import { useImagePickerContext } from '../lib/context';
import type { ImagePickerTriggerProps } from '../types';

const TRIGGER_CLASS =
  'group relative overflow-hidden border border-border bg-muted p-0 text-foreground shadow-sm hover:bg-muted/80 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background data-[shape=circle]:rounded-full data-[shape=rounded]:rounded-lg data-[size=default]:size-20 data-[size=large]:size-24';

/** The picture (or initials) that opens the dialog. */
export function ImagePickerTrigger({
  ref,
  initials: initialsProp,
  size: sizeProp,
  shape: shapeProp,
  className,
  disabled: disabledProp,
}: ImagePickerTriggerProps) {
  const picker = useImagePickerContext('ImagePickerTrigger');
  const CameraIcon = picker.slots?.camera ?? Camera;
  const initials = initialsProp ?? picker.initials;
  const size = sizeProp ?? picker.size;
  const shape = shapeProp ?? picker.shape;
  const disabled = picker.disabled || disabledProp;
  const title = picker.isOnboarding ? picker.labels.chooseTitle : picker.labels.changeTitle;

  return (
    <Button
      ref={ref}
      type="button"
      variant="ghost"
      disabled={disabled}
      onClick={() => picker.setOpen(true)}
      aria-haspopup="dialog"
      aria-expanded={picker.open}
      aria-label={!picker.selectedUrl && initials && initials !== '?' ? `${title} ${initials}` : title}
      className={cn(TRIGGER_CLASS, className)}
      data-slot="image-picker-trigger"
      data-size={size}
      data-shape={shape}
    >
      {picker.selectedUrl ? (
        <img
          src={picker.selectedUrl}
          alt={picker.alt}
          className="size-full object-cover"
          data-slot="image-picker-trigger-image"
        />
      ) : (
        <span
          aria-hidden
          className="flex size-full items-center justify-center bg-primary/10 text-lg font-semibold text-primary"
          data-slot="image-picker-trigger-fallback"
        >
          {initials}
        </span>
      )}
      <span
        aria-hidden
        className="absolute inset-0 flex items-center justify-center bg-black/40 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
        data-slot="image-picker-trigger-overlay"
      >
        <CameraIcon className="size-6" />
      </span>
    </Button>
  );
}
