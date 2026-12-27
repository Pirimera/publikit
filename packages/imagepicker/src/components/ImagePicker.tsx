import { useCallback, useMemo, useState } from 'react';
import { cn } from '@publikit/utils';
import { resolveImagePickerClassNames } from '../lib/class-names';
import { ImagePickerContext, type ImagePickerContextValue } from '../lib/context';
import { useImagePickerLabels } from '../hooks/useImagePickerLabels';
import { useImagePickerController } from '../hooks/useImagePickerController';
import type { ImagePickerProps } from '../types';
import { ImagePickerContent } from './ImagePickerContent';
import { ImagePickerTrigger } from './ImagePickerTrigger';

/**
 * Root: holds the value, crop state and callbacks. Default children are the trigger and the
 * dialog; pass your own parts to lay them out differently, or omit the trigger for a
 * host-owned open button (`open` / `onOpenChange`).
 */
export function ImagePicker(props: ImagePickerProps) {
  const {
    config,
    presets = [],
    initials = '?',
    size = 'default',
    alt = 'Image',
    labels: labelsProp,
    classNames: classNamesProp,
    features,
    slots,
    disabled = false,
    open: openProp,
    onOpenChange,
    children,
    className,
  } = props;

  const isOnboarding = props.mode === 'onboarding';
  const labels = useImagePickerLabels(labelsProp);
  const classNames = useMemo(() => resolveImagePickerClassNames(classNamesProp), [classNamesProp]);
  const showPresets = features?.presets !== false && presets.length > 0;
  const showRemove = features?.remove !== false;

  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = openProp ?? uncontrolledOpen;
  const setOpen = useCallback(
    (next: boolean) => {
      if (next && disabled) return;
      onOpenChange?.(next);
      if (openProp === undefined) setUncontrolledOpen(next);
    },
    [onOpenChange, openProp, disabled],
  );

  const selectedUrl = props.mode === 'onboarding' ? props.value?.url ?? null : props.value;
  const controller = useImagePickerController(props, open, labels);

  const value = useMemo<ImagePickerContextValue>(
    () => ({
      isOnboarding,
      config,
      presets,
      selectedUrl,
      initials,
      size,
      shape: config.shape,
      alt,
      labels,
      classNames,
      slots,
      disabled,
      showPresets,
      showRemove,
      open,
      setOpen,
      ...controller,
    }),
    [
      isOnboarding,
      config,
      presets,
      selectedUrl,
      initials,
      size,
      alt,
      labels,
      classNames,
      slots,
      disabled,
      showPresets,
      showRemove,
      open,
      setOpen,
      controller,
    ],
  );

  return (
    <ImagePickerContext.Provider value={value}>
      <div className={cn('inline-flex', className)} data-slot="image-picker">
        {children ?? (
          <>
            <ImagePickerTrigger />
            <ImagePickerContent />
          </>
        )}
      </div>
    </ImagePickerContext.Provider>
  );
}
