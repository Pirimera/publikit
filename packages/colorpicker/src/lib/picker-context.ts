import { createContext, useContext } from 'react';
import type { ColorPickerValueChangeDetails } from '@publikit/ui';
import type { ColorFormat, HsvaColor } from './color-model';
import type { ColorPickerLabels } from '../types';

/** What the parts of one picker share, read from the root. */
export interface ColorPickerContextValue {
  /** The root's value, as it writes it. */
  value: string;
  /** The same color for the area, sliders and contrast math; a grey keeps its hue. */
  hsva: HsvaColor;
  alpha: boolean;
  disabled: boolean;
  labels: ColorPickerLabels;
  format: ColorFormat;
  setFormat: (format: ColorFormat) => void;
  /** A change from a nested root (RGB / HSL channels, swatch lists). */
  onValueChange: (value: string, details: ColorPickerValueChangeDetails) => void;
  /** A color the panel's own tools made (random, contrast-safe random). */
  setHsva: (hsva: HsvaColor) => void;
  recentColors?: string[];
  favoriteColors?: string[];
  /** Stars or unstars the current color; absent without `onFavoriteColorsChange`. */
  toggleFavorite?: () => void;
  /** Adds the current color to the recent colors, when the picker has them. */
  pushRecent: () => void;
}

export const ColorPickerContext = createContext<ColorPickerContextValue | null>(null);

export function useColorPickerContext(part: string): ColorPickerContextValue {
  const context = useContext(ColorPickerContext);
  if (!context) throw new Error(`${part} renders inside ColorPicker`);
  return context;
}

/** Set by `ColorPickerPopover`, so `ColorPickerContent` renders as its popup. */
export const ColorPickerPopoverContext = createContext(false);
