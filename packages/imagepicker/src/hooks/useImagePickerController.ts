import { useLayoutEffect, useRef, useState } from 'react';
import { cropImage, type ImageCrop } from '@publikit/ui';
import { IMAGE_PICKER_CONSTANTS } from '../lib/constants';
import { presetToBlob } from '../presetToBlob';
import { deliverImage } from './usePresetAwareChange';
import type { ImagePickerProps, ImagePickerErrorLabels } from '../types';

/** One active operation per root. Closing or disabling it invalidates every pending continuation. */
export function useImagePickerController(props: ImagePickerProps, open: boolean, labels: ImagePickerErrorLabels) {
  const [imageSrc, setImageSrc] = useState('');
  const [crop, setCrop] = useState<ImageCrop>();
  const [stage, setStage] = useState<'processing' | 'uploading' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const source = useRef<{ url: string; type: string } | null>(null);
  const operation = useRef<AbortController | null>(null);

  const releaseSource = () => {
    if (source.current) URL.revokeObjectURL(source.current.url);
    source.current = null;
  };

  const reset = () => {
    releaseSource();
    setImageSrc('');
    setCrop(undefined);
    setStage(null);
    setError(null);
  };

  // Reset local state before a new session paints, without remounting the trigger or dialog.
  const session = `${open}:${!!props.disabled}:${props.mode ?? 'edit'}`;
  const [previous, setPrevious] = useState(session);
  if (previous !== session) {
    setPrevious(session);
    setImageSrc('');
    setCrop(undefined);
    setStage(null);
    setError(null);
  }
  useLayoutEffect(() => () => {
    operation.current?.abort();
    operation.current = null;
    releaseSource();
  }, [session]);

  const notify = (message: string) => {
    setError(message);
    props.onError?.(message);
  };

  const onSelectFile = (file: File) => {
    if (props.disabled || operation.current) return;
    reset();
    const url = URL.createObjectURL(file);
    source.current = { url, type: file.type };
    setImageSrc(url);
  };

  const onImageError = () => {
    if (!imageSrc || source.current?.url !== imageSrc) return;
    reset();
    notify(labels.processFailed);
  };

  const run = async (prepare: (signal: AbortSignal) => Promise<Blob> | null): Promise<boolean> => {
    if (props.disabled || operation.current) return false;
    const controller = new AbortController();
    const { signal } = controller;
    operation.current = controller;
    setError(null);
    setStage('processing');
    let failure = labels.processFailed;
    try {
      const pending = prepare(signal);
      if (!pending) {
        await props.onChange(null);
      } else {
        const blob = await pending;
        if (signal.aborted) return false;
        if (props.mode !== 'onboarding') {
          failure = labels.uploadFailed;
          setStage('uploading');
        }
        await deliverImage(blob, props, signal);
      }
      if (signal.aborted) return false;
      reset();
      return true;
    } catch {
      if (!signal.aborted) notify(failure);
      return false;
    } finally {
      if (operation.current === controller) {
        operation.current = null;
        setStage(null);
      }
    }
  };

  return {
    cropMode: Boolean(imageSrc),
    imageSrc,
    crop,
    setCrop,
    error,
    uploading: stage === 'uploading',
    processing: stage !== null,
    onSelectFile,
    onImageError,
    onRejectFiles: (reasons: readonly string[]) => {
      if (!props.disabled && !operation.current) {
        notify(reasons.includes('file-too-large') ? labels.fileTooLarge : labels.invalidFileType);
      }
    },
    applyCrop: (image: HTMLImageElement) => {
      if (!crop || !imageSrc || source.current?.url !== imageSrc) {
        notify(labels.cropAreaRequired);
        return Promise.resolve(false);
      }
      const type = source.current.type === 'image/jpeg' ? IMAGE_PICKER_CONSTANTS.CROP_OUTPUT_TYPE : 'image/png';
      return run(() => cropImage(image, crop, { type, quality: IMAGE_PICKER_CONSTANTS.CROP_QUALITY }));
    },
    cancelCrop: () => {
      operation.current?.abort();
      operation.current = null;
      reset();
    },
    selectPreset: (url: string) => run(signal => presetToBlob(url, signal)),
    remove: () => run(() => null),
  };
}
