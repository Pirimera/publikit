import type { ImagePickerConfig, ImagePickerPreset } from './types';

/**
 * Turns an eager `import.meta.glob('…/*.svg', { query: '?url', import: 'default' })`
 * result into presets ordered by path.
 */
export function presetsFromGlob(modules: Record<string, string>): ImagePickerPreset[] {
  return Object.entries(modules)
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
    .map(([path, url]) => ({
      id: path.slice(path.lastIndexOf('/') + 1, -'.svg'.length),
      url,
    }));
}

export const CIRCULAR_CROP: ImagePickerConfig = {
  shape: 'circle',
  aspectRatio: 1,
};

export const SQUARE_CROP: ImagePickerConfig = {
  shape: 'rounded',
  aspectRatio: 1,
};

export const FREE_CROP: ImagePickerConfig = {
  shape: 'rounded',
  aspectRatio: undefined,
};
