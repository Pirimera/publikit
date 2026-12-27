import type { ReactNode } from 'react';
import type { ColorFormat } from './lib/color-model';
import type { ContrastCategory, ContrastContent, ContrastLevel } from './lib/contrast';

/** Class overrides for the parts inside `ColorPickerContent`; every other part takes `className`. */
export interface ColorPickerClassNames {
  /** The panel's hex field. */
  hexInput?: string;
  area?: string;
  hue?: string;
  alpha?: string;
  fields?: string;
  presets?: string;
  recent?: string;
  favorites?: string;
  harmony?: string;
  tintsShades?: string;
  eyedropper?: string;
  random?: string;
  randomContrastSafe?: string;
  copy?: string;
  favorite?: string;
  formatToggle?: string;
  preview?: string;
  dualPreview?: string;
  contrastBar?: string;
  contrastCurve?: string;
  contrastMenu?: string;
}

/**
 * Every string the picker shows or announces. Keys ending in `Short` are the
 * visible tags; the rest are full accessible names. `{name}` placeholders are
 * filled in, so a translation can put them where its grammar needs.
 */
export interface ColorPickerLabels {
  /** The trigger button and the inline picker's group. */
  swatch: string;
  eyedropper: string;
  random: string;
  randomContrastSafe: string;
  /** Shown when no color can meet the target at the selected opacity. */
  contrastUnavailable?: string;
  copy: string;
  copied: string;
  favoriteAdd: string;
  favoriteRemove: string;
  hex: string;
  red: string;
  green: string;
  blue: string;
  hue: string;
  saturation: string;
  lightness: string;
  alpha: string;
  redShort: string;
  greenShort: string;
  blueShort: string;
  hueShort: string;
  saturationShort: string;
  lightnessShort: string;
  alphaShort: string;
  /** The saturation/brightness area. */
  area: string;
  presets: string;
  /** One of several unlabeled preset groups: `{index}` from 1. */
  presetsGroup: string;
  recent: string;
  favorites: string;
  harmony: string;
  /** The harmony swatches: `{mode}` is the mode's full name. */
  harmonyColors: string;
  harmonyComplementary: string;
  harmonyAnalogous: string;
  harmonyTriad: string;
  harmonySplit: string;
  harmonyTetradic: string;
  harmonyComplementaryShort: string;
  harmonyAnalogousShort: string;
  harmonyTriadShort: string;
  harmonySplitShort: string;
  harmonyTetradicShort: string;
  tintsShades: string;
  /** The selected-color chip: `{color}` is its hex. */
  preview: string;
  dualPreview: string;
  previewText: string;
  previewIcon: string;
  formatHex: string;
  formatRgb: string;
  formatHsl: string;
  /** The format button, which moves to the next format: `{format}` is the current one. */
  formatSwitch: string;
  contrast: string;
  contrastPass: string;
  contrastFail: string;
  /** Announced when the ratio changes: `{ratio}` (like `4.50 : 1`), `{result}` (pass / fail text) and `{level}`. */
  contrastStatus: string;
  contrastSettings: string;
  contrastCategory: string;
  contrastCategoryAuto: string;
  contrastCategoryLargeText: string;
  contrastCategoryNormalText: string;
  contrastCategoryGraphics: string;
  contrastLevelGroup: string;
  contrastLevelAa: string;
  contrastLevelAaa: string;
  /** A level choice: `{level}` is its name, `{threshold}` its minimum ratio (like `4.5 : 1`). */
  contrastLevelOption: string;
  /** Shown on the AAA option when the category has no AAA tier. */
  contrastLevelUnavailable: string;
}

/**
 * Panel / chrome section visibility. Every section defaults to `true` when
 * omitted; pass `false` to hide. Data-driven strips (presets, recent,
 * favorites) still require their data props to render.
 */
export interface ColorPickerSections {
  /** Saturation / brightness area. */
  area: boolean;
  /** Hex / RGB / HSL fields inside the panel (the `format` toggle cycles them). */
  fields: boolean;
  /** Hue slider. */
  hue: boolean;
  /** Alpha slider (also controlled by top-level `alpha` for output). */
  alpha: boolean;
  /** Round selected-color chip next to the sliders. */
  preview: boolean;
  /** Live text + icon samples. */
  dualPreview: boolean;
  /**
   * Contrast ratio bar (and AA curve on the area). Requires
   * `contrastAgainst` to have an effect.
   */
  contrast: boolean;
  /** EyeDropper tool (when supported). */
  eyedropper: boolean;
  /** Random + contrast-safe random tools. */
  random: boolean;
  /** Copy-to-clipboard tool. */
  copy: boolean;
  /** Harmony strip. */
  harmony: boolean;
  /** Tints & shades strip. */
  tintsShades: boolean;
  /** Preset groups (needs `presets` data). */
  presets: boolean;
  /** Recent colors strip (needs `recentColors`). */
  recent: boolean;
  /** Favorites strip (needs `favoriteColors`). */
  favorites: boolean;
}

export interface ColorPickerProps {
  /** Any CSS color. */
  value: string;
  /**
   * The new color, always as hex: `#rrggbb`, or `#rrggbbaa` while it is translucent.
   * With `alpha={false}` it is always opaque `#rrggbb`.
   */
  onChange: (value: string) => void;
  /** Alpha slider and field; `false` makes every emitted color opaque. Default: `true`. */
  alpha?: boolean;
  disabled?: boolean;
  /**
   * Which fields the panel shows: hex, RGB or HSL. Display only: it never changes what
   * `onChange` emits, and switching it emits nothing. Uncontrolled by default; pass with
   * `onFormatChange` to control.
   */
  format?: ColorFormat;
  onFormatChange?: (format: ColorFormat) => void;
  /** Pushed when focus leaves the picker or its popover closes. */
  recentColors?: string[];
  onRecentColorsChange?: (colors: string[]) => void;
  /** Default: `8`. */
  maxRecent?: number;
  /**
   * User favorites. With `onFavoriteColorsChange`, a star control toggles the current
   * color. Persistence is the consumer's job.
   */
  favoriteColors?: string[];
  onFavoriteColorsChange?: (colors: string[]) => void;
  /** Default: `12`. */
  maxFavorites?: number;
  labels?: Partial<ColorPickerLabels>;
  /** The root is a `group`; name it when the picker is a panel in the page. */
  id?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  className?: string;
  /** `ColorPickerPopover`, `ColorPickerField`, `ColorPickerInputGroup` or `ColorPickerContent`. */
  children: ReactNode;
}

export type { ColorFormat, ContrastCategory, ContrastContent, ContrastLevel };
export type { ColorPresetGroup, ColorPresets } from './lib/palette';
