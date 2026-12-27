import { Button, ColorPickerChannelInput, ColorPickerInput, type ColorChannel } from '@publikit/ui';
import { cn } from '@publikit/utils';
import type { ColorFormat } from '../lib/color-model';
import { fillLabel } from '../lib/labels';
import { SOFT_FIELD_CLASS } from '../lib/styles';
import { NestedPickerRoot } from './NestedPickerRoot';
import type { ColorPickerClassNames, ColorPickerLabels } from '../types';

const NEXT_FORMAT: Record<ColorFormat, ColorFormat> = { hex: 'rgb', rgb: 'hsl', hsl: 'hex' };

function formatLabel(format: ColorFormat, labels: ColorPickerLabels): string {
  switch (format) {
    case 'hex':
      return labels.formatHex;
    case 'rgb':
      return labels.formatRgb;
    case 'hsl':
      return labels.formatHsl;
    default: {
      const _exhaustive: never = format;
      return _exhaustive;
    }
  }
}

type ChannelLabel = { channel: ColorChannel; name: string; short: string };

function channelsOf(format: Exclude<ColorFormat, 'hex'>, labels: ColorPickerLabels): ChannelLabel[] {
  switch (format) {
    case 'rgb':
      return [
        { channel: 'red', name: labels.red, short: labels.redShort },
        { channel: 'green', name: labels.green, short: labels.greenShort },
        { channel: 'blue', name: labels.blue, short: labels.blueShort },
      ];
    case 'hsl':
      return [
        { channel: 'hue', name: labels.hue, short: labels.hueShort },
        { channel: 'saturation', name: labels.saturation, short: labels.saturationShort },
        { channel: 'lightness', name: labels.lightness, short: labels.lightnessShort },
      ];
    default: {
      const _exhaustive: never = format;
      return _exhaustive;
    }
  }
}

/** A channel number with its short tag inside the box; the tag is visual, the input carries the full name. */
function ChannelField({ channel, name, short, className }: ChannelLabel & { className?: string }) {
  return (
    <label className={cn('relative min-w-0 flex-1', className)}>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 start-1 flex items-center text-[10px] font-medium text-muted-foreground"
      >
        {short}
      </span>
      <ColorPickerChannelInput channel={channel} aria-label={name} className={cn(SOFT_FIELD_CLASS, 'ps-4 pe-0.5')} />
    </label>
  );
}

/**
 * Hex, RGB or HSL fields, with a button that cycles them. RGB and HSL channels belong to
 * those spaces, so their inputs sit in a nested root over the same value; the alpha field
 * stays on the outer root. Renders inside the picker root.
 */
export function ColorFields({
  format,
  alpha,
  disabled,
  labels,
  classNames,
  onFormatChange,
}: {
  format: ColorFormat;
  alpha: boolean;
  disabled?: boolean;
  labels: ColorPickerLabels;
  classNames?: ColorPickerClassNames;
  onFormatChange: (format: ColorFormat) => void;
}) {
  const current = formatLabel(format, labels);
  return (
    <div className={cn('flex items-center gap-1', classNames?.fields)} data-slot="color-picker-fields">
      <Button
        type="button"
        variant="ghost"
        size="compact"
        disabled={disabled}
        className={cn(
          'w-9 shrink-0 justify-start px-1 font-mono text-[10px] uppercase text-muted-foreground hover:text-foreground',
          classNames?.formatToggle,
        )}
        onClick={() => onFormatChange(NEXT_FORMAT[format])}
        aria-label={fillLabel(labels.formatSwitch, { format: current })}
      >
        {current}
      </Button>

      {format === 'hex' ? (
        <ColorPickerInput
          aria-label={labels.hex}
          className={cn(SOFT_FIELD_CLASS, 'flex-1 uppercase', classNames?.hexInput)}
        />
      ) : (
        <NestedPickerRoot
          aria-label={current}
          space={format === 'rgb' ? 'srgb' : 'hsl'}
          className="flex min-w-0 flex-1 gap-1"
        >
          {channelsOf(format, labels).map((item) => (
            <ChannelField key={item.channel} {...item} />
          ))}
        </NestedPickerRoot>
      )}

      {alpha && (
        <ChannelField channel="alpha" name={labels.alpha} short={labels.alphaShort} className={format === 'hex' ? 'w-[4.5rem] flex-none' : 'w-11 flex-none'} />
      )}
    </div>
  );
}
