import { mixColor, type Color } from '@ui-sdk/core/color';
import { hsvaToColor, hsvaToHex, normalizeValue, toHex, type HsvaColor } from './color-model';

export type HarmonyMode =
  | 'complementary'
  | 'analogous'
  | 'triad'
  | 'split'
  | 'tetradic';

const HARMONY_OFFSETS: Record<HarmonyMode, number[]> = {
  complementary: [180],
  analogous: [-30, 30],
  triad: [120, 240],
  split: [150, 210],
  tetradic: [90, 180, 270],
};

export const HARMONY_MODES: HarmonyMode[] = [
  'complementary',
  'analogous',
  'triad',
  'split',
  'tetradic',
];

function wrapHue(h: number): number {
  return ((h % 360) + 360) % 360;
}

/** Related hues for the harmony mode, as hex, without the seed itself. Alpha carries over. */
export function harmonyColors(hsva: HsvaColor, mode: HarmonyMode): string[] {
  return HARMONY_OFFSETS[mode].map((offset) => hsvaToHex({ ...hsva, h: wrapHue(hsva.h + offset) }));
}

/**
 * Deep shade → base → light tint, as hex: the base mixed toward black and toward
 * white in Oklab, so the steps look evenly spaced. `steps` per side (3 → 7 swatches).
 */
export function tintShadeColors(hsva: HsvaColor, steps = 3): string[] {
  const base = hsvaToColor(hsva);
  // Same alpha as the base: the mix is premultiplied, so an opaque end would change it.
  const black: Color = { space: 'srgb', coords: [0, 0, 0], alpha: hsva.a };
  const white: Color = { space: 'srgb', coords: [1, 1, 1], alpha: hsva.a };
  const mix = (target: Color, i: number) => toHex(mixColor(base, target, i / (steps + 1)));

  const shades = Array.from({ length: steps }, (_, index) => mix(black, steps - index));
  const tints = Array.from({ length: steps }, (_, index) => mix(white, index + 1));
  return [...shades, toHex(base), ...tints];
}

export interface ColorPresetGroup {
  /** Optional stable id for React keys. */
  id?: string;
  label: string;
  colors: string[];
}

/** Flat list or labeled groups. */
export type ColorPresets = string[] | ColorPresetGroup[];

function isPresetGroupList(presets: ColorPresets): presets is ColorPresetGroup[] {
  return presets.length > 0 && typeof presets[0] === 'object';
}

/** Normalize flat `string[]` into a single unlabeled group. */
export function normalizePresets(presets?: ColorPresets): ColorPresetGroup[] {
  if (!presets || presets.length === 0) return [];
  if (isPresetGroupList(presets)) {
    return presets.filter((group) => group.colors.length > 0);
  }
  return [{ label: '', colors: presets }];
}

/** Match the same sRGB value across hex, named and functional CSS colors. */
export function colorKey(color: string): string {
  return normalizeValue(color, true).toLowerCase();
}

export function colorListIncludes(colors: string[], color: string): boolean {
  const needle = colorKey(color);
  return colors.some((item) => colorKey(item) === needle);
}

/** Toggle `color` in a favorites list (move to front when adding). */
export function toggleFavoriteColor(
  favorites: string[],
  color: string,
  maxFavorites = 12,
): string[] {
  const needle = colorKey(color);
  if (favorites.some((item) => colorKey(item) === needle)) {
    return favorites.filter((item) => colorKey(item) !== needle);
  }
  return [color, ...favorites].slice(0, Math.max(0, maxFavorites));
}
