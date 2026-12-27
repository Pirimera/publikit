import { useCallback, useEffect, useEffectEvent, useState } from 'react';
import { ColorPicker as ColorPickerRoot, type ColorPickerValueChangeDetails } from '@publikit/ui';
import { cn } from '@publikit/utils';
import { colorToHsva, hsvaToHex, normalizeValue, toHex, type ColorFormat, type HsvaColor } from '../lib/color-model';
import { useColorPickerLabels } from '../hooks/useColorPickerLabels';
import { colorKey, toggleFavoriteColor } from '../lib/palette';
import { ColorPickerContext } from '../lib/picker-context';
import type { ColorPickerProps } from '../types';

const DEFAULT_MAX_FAVORITES = 12;
const DEFAULT_MAX_RECENT = 8;
const FALLBACK_VALUE = '#000000';

/**
 * One solid color, shared by the parts inside: `ColorPickerPopover` with
 * `ColorPickerTrigger` and `ColorPickerContent`, `ColorPickerField`, or a
 * `ColorPickerContent` on its own for a panel in the page.
 *
 * It is one UI SDK color picker root, so every part edits the same value and a grey
 * keeps the hue its sliders show. A color joins the recent colors when focus leaves
 * the picker.
 */
export function ColorPicker({
  value,
  onChange,
  alpha = true,
  disabled = false,
  format: formatProp,
  onFormatChange,
  recentColors,
  onRecentColorsChange,
  maxRecent = DEFAULT_MAX_RECENT,
  favoriteColors,
  onFavoriteColorsChange,
  maxFavorites = DEFAULT_MAX_FAVORITES,
  labels: labelsProp,
  className,
  children,
  ...rootProps
}: ColorPickerProps) {
  const labels = useColorPickerLabels(labelsProp);

  const [internalFormat, setInternalFormat] = useState<ColorFormat>(formatProp ?? 'hex');
  const format = formatProp ?? internalFormat;
  /** Display format only — switching it must not dirty the consumer's value. */
  const setFormat = (next: ColorFormat) => {
    if (formatProp === undefined) setInternalFormat(next);
    onFormatChange?.(next);
  };

  /** The root is controlled with hex as it writes it, so an echoed value keeps its own hue on greys. */
  const normalized = normalizeValue(value, alpha);
  const valid = /^#[\da-f]{6}([\da-f]{2})?$/i.test(normalized);
  const pickerValue = valid ? normalized : FALLBACK_VALUE;

  const emit = useCallback(
    (next: string) => {
      if (next !== value) onChange(next);
    },
    [onChange, value],
  );

  const handleValueChange = useCallback(
    (next: string, details: ColorPickerValueChangeDetails) => {
      // Without alpha, a translucent color (typed or a preset) lands opaque.
      emit(alpha || details.color.alpha >= 1 ? next : toHex(details.color, false));
    },
    [alpha, emit],
  );

  const setHsva = useCallback((next: HsvaColor) => emit(hsvaToHex(next, alpha)), [alpha, emit]);

  // A field can commit its draft in the very blur that leaves the picker.
  // Wait for the consumer's controlled value before adding it to recents.
  const [recentRequest, setRecentRequest] = useState(0);
  const pushRecent = useCallback(() => {
    if (!disabled && onRecentColorsChange) setRecentRequest((n) => n + 1);
  }, [disabled, onRecentColorsChange]);
  const saveRecent = useEffectEvent(() => {
    if (disabled || !valid || !onRecentColorsChange) return;
    const previous = recentColors ?? [];
    const updated = [
      pickerValue,
      ...previous.filter((color) => colorKey(color) !== pickerValue),
    ].slice(0, Math.max(0, maxRecent));
    const changed = updated.length !== previous.length || updated.some((color, i) => color !== previous[i]);
    if (changed) onRecentColorsChange(updated);
  });
  useEffect(() => {
    if (recentRequest) saveRecent();
  }, [recentRequest]);

  const toggleFavorite = onFavoriteColorsChange
    ? () => onFavoriteColorsChange(toggleFavoriteColor(favoriteColors ?? [], pickerValue, maxFavorites))
    : undefined;

  return (
    <ColorPickerRoot
      {...rootProps}
      value={pickerValue}
      onValueChange={handleValueChange}
      format="hex"
      disabled={disabled}
      className={cn('data-[disabled]:opacity-50', className)}
      onBlur={(event) => {
        // The popover renders in place, so moving into it keeps focus inside the picker.
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) pushRecent();
      }}
    >
      {(state) => (
        <ColorPickerContext.Provider
          value={{
            value: state.value,
            hsva: colorToHsva(state.color),
            alpha,
            disabled,
            labels,
            format,
            setFormat,
            onValueChange: handleValueChange,
            setHsva,
            recentColors,
            favoriteColors,
            toggleFavorite,
            pushRecent,
          }}
        >
          {children}
        </ColorPickerContext.Provider>
      )}
    </ColorPickerRoot>
  );
}

ColorPicker.displayName = 'ColorPicker';
