import { useCallback, useMemo } from 'react';
import { DEFAULT_IMAGE_PICKER_LABELS } from '../lib/labels';
import { presetToBlob } from '../presetToBlob';
import type { ImagePickerData, ImagePickerPreset, NotifyFn, UploadFn } from '../types';

type Destination =
  | { mode?: 'edit'; onUpload: UploadFn; onChange: (url: string | null) => void }
  | { mode: 'onboarding'; onChange: (data: ImagePickerData | null) => void };

/** Only a successfully handed-off preview belongs to the host. */
export async function deliverImage(blob: Blob, target: Destination, signal: AbortSignal) {
  signal.throwIfAborted();
  if (target.mode === 'onboarding') {
    const url = URL.createObjectURL(blob);
    try {
      await target.onChange({ type: 'custom', url, blob });
    } catch (error) {
      URL.revokeObjectURL(url);
      throw error;
    }
    return;
  }
  const uploaded = await target.onUpload(blob, signal);
  signal.throwIfAborted();
  if (!uploaded) throw new Error('Image upload returned no URL');
  await target.onChange(uploaded);
}

/** Adapt a host-owned preset selector to the same delivery rules as the picker. */
export function usePresetAwareChange(
  presets: ImagePickerPreset[],
  upload: UploadFn,
  onError?: NotifyFn,
  uploadFailedMessage: string = DEFAULT_IMAGE_PICKER_LABELS.uploadFailed,
) {
  const presetUrls = useMemo(() => new Set(presets.map((preset) => preset.url)), [presets]);
  const convert = useCallback(async (url: string, target: Destination, signal = new AbortController().signal) => {
    try {
      await deliverImage(await presetToBlob(url, signal), target, signal);
    } catch {
      if (!signal.aborted) onError?.(uploadFailedMessage);
    }
  }, [onError, uploadFailedMessage]);

  const toEditChange = useCallback(
    (onChange: (url: string | null) => void) =>
      async (url: string | null, signal?: AbortSignal) => {
        if (signal?.aborted) return;
        if (!url || !presetUrls.has(url)) return onChange(url);
        await convert(url, { onChange, onUpload: upload }, signal);
      },
    [presetUrls, upload, convert],
  );

  const toOnboardingChange = useCallback(
    (onChange: (data: ImagePickerData | null) => void) =>
      async (data: ImagePickerData | null, signal?: AbortSignal) => {
        if (signal?.aborted) return;
        if (data?.type !== 'preset') return onChange(data);
        await convert(data.url, { mode: 'onboarding', onChange }, signal);
      },
    [convert],
  );

  return { toEditChange, toOnboardingChange };
}
