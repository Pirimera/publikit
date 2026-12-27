import { clamp } from '@publikit/utils';
import { convertColor, formatColor, parseColor, type Color } from '@ui-sdk/core/color';

/** What the panel's fields show. The value `onChange` emits is always hex. */
export type ColorFormat = 'hex' | 'rgb' | 'hsl';

/** Hue 0–360; saturation, value and alpha 0–1. The picker's working model, as the area and sliders edit it. */
export interface HsvaColor {
  h: number;
  s: number;
  v: number;
  a: number;
}

export function hsvaToColor({ h, s, v, a }: HsvaColor): Color {
  return { space: 'hsv', coords: [h, s * 100, v * 100], alpha: a };
}

/** A grey has no hue; it gets `fallbackHue`. The end of the hue track stays below 360 so it never wraps to 0. */
export function colorToHsva(color: Color, fallbackHue = 0): HsvaColor {
  const [h, s, v] = convertColor(color, 'hsv').coords;
  const hue = h ?? fallbackHue;
  return {
    h: hue >= 360 ? 359.999 : hue,
    s: (s ?? 0) / 100,
    v: (v ?? 0) / 100,
    a: color.alpha,
  };
}

/** Any CSS color, or null when the text isn't one. */
export function parseHsva(text: string): HsvaColor | null {
  const color = parseColor(text);
  if (!color) return null;
  // Project out-of-gamut input to the same sRGB cube as the hex output.
  const [r, g, b] = convertColor(color, 'srgb').coords;
  return colorToHsva({
    space: 'srgb',
    coords: [clamp(r ?? 0, 0, 1), clamp(g ?? 0, 0, 1), clamp(b ?? 0, 0, 1)],
    alpha: color.alpha,
  });
}

/** `#rrggbb`, or `#rrggbbaa` when the color is translucent and `alpha` keeps it. */
export function toHex(color: Color, alpha = true): string {
  return formatColor(alpha ? color : { ...color, alpha: 1 }, 'hex');
}

export function hsvaToHex(hsva: HsvaColor, alpha = true): string {
  return toHex(hsvaToColor(hsva), alpha);
}

/** The color as `value` text: hex, opaque unless `alpha`. Text that isn't a color comes back unchanged. */
export function normalizeValue(text: string, alpha: boolean): string {
  const color = parseColor(text);
  return color ? toHex(color, alpha) : text;
}

/** The color as the panel's fields write it, for copying. */
export function formatAs(hsva: HsvaColor, format: ColorFormat, alpha: boolean): string {
  const color = hsvaToColor(alpha ? hsva : { ...hsva, a: 1 });
  switch (format) {
    case 'hex':
      return formatColor(color, 'hex');
    case 'rgb':
      return formatColor(color, 'srgb', { precision: 3 });
    case 'hsl':
      return formatColor(color, 'hsl', { precision: 3 });
    default: {
      const _exhaustive: never = format;
      return _exhaustive;
    }
  }
}

/** Fully saturated, fully bright color of a hue, for the hue thumb. */
export function hueHex(h: number): string {
  return hsvaToHex({ h, s: 1, v: 1, a: 1 });
}
