import type { ColorPickerSections } from '../types';

export const DEFAULT_COLOR_PICKER_SECTIONS: ColorPickerSections = {
  area: true,
  fields: true,
  hue: true,
  alpha: true,
  preview: true,
  dualPreview: true,
  contrast: true,
  eyedropper: true,
  random: true,
  copy: true,
  harmony: true,
  tintsShades: true,
  presets: true,
  recent: true,
  favorites: true,
};

/**
 * Resolve section visibility: defaults ← `sections` ← optional `alpha` override.
 */
export function resolveColorPickerSections(
  sections?: Partial<ColorPickerSections>,
  alpha?: boolean,
): ColorPickerSections {
  return {
    ...DEFAULT_COLOR_PICKER_SECTIONS,
    ...sections,
    ...(alpha !== undefined ? { alpha } : {}),
  };
}
