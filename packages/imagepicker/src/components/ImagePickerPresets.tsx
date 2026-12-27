import { useCallback, useState } from 'react';
import { Camera, Check } from 'lucide-react';
import { Badge, Listbox, ListboxItem, ListboxItemIndicator } from '@publikit/ui';
import { cn } from '@publikit/utils';
import { useImagePickerContext } from '../lib/context';
import type { ImagePickerPresetsProps } from '../types';

/** Preset tiles as a listbox: one tab stop; arrows and typing move between them. */
export function ImagePickerPresets({ className }: ImagePickerPresetsProps) {
  const picker = useImagePickerContext('ImagePickerPresets');
  const FallbackIcon = picker.slots?.camera ?? Camera;
  const CheckIcon = picker.slots?.check ?? Check;
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});
  const handleImageError = useCallback((url: string) => {
    setFailedIds((prev) => ({ ...prev, [url]: true }));
  }, []);

  const blocked = picker.disabled || picker.processing;
  const byUrl = new Map(picker.presets.map((preset) => [preset.url, preset]));

  return (
    <Listbox
      aria-label={picker.labels.presets}
      activation="manual"
      disabled={blocked}
      aria-busy={picker.processing || undefined}
      value={picker.selectedUrl && byUrl.has(picker.selectedUrl) ? picker.selectedUrl : null}
      onValueChange={(url) => {
        if (url && !blocked) void picker.selectPreset(url).then(ok => { if (ok) picker.setOpen(false); });
      }}
      className={cn(picker.classNames.presetGrid, 'border-0 bg-transparent p-0', className)}
      data-slot="image-picker-presets"
    >
      {picker.presets.map((preset, index) => {
        const failed = failedIds[preset.url] === true;
        const name = preset.label ?? `${picker.alt} ${index + 1}`;
        return (
          <ListboxItem
            key={preset.id}
            value={preset.url}
            disabled={failed}
            label={name}
            aria-label={name}
            className={picker.classNames.presetItem}
            data-shape={picker.shape}
            data-slot="image-picker-preset-item"
          >
            {failed ? (
              <span className={picker.classNames.presetFallback} data-slot="image-picker-preset-fallback">
                <FallbackIcon className="size-4 text-muted-foreground" />
              </span>
            ) : (
              <img
                src={preset.url}
                alt=""
                className={picker.classNames.presetImage}
                data-slot="image-picker-preset-image"
                onError={() => handleImageError(preset.url)}
              />
            )}
            <ListboxItemIndicator
              className={cn(picker.classNames.presetCheckBadge, 'ms-0')}
              data-slot="image-picker-preset-check"
            >
              <Badge className="flex size-4 items-center justify-center rounded-full p-0">
                <CheckIcon className="size-3" />
              </Badge>
            </ListboxItemIndicator>
          </ListboxItem>
        );
      })}
    </Listbox>
  );
}
