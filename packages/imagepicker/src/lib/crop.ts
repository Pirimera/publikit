import type { ImageCrop } from '@publikit/ui';

/**
 * The largest crop at `aspect` in the middle of a `width` by `height` image,
 * or the whole image without one, so a plain Apply keeps as much as it can.
 */
export function largestCenteredCrop(width: number, height: number, aspect?: number): ImageCrop {
  if (!aspect || aspect <= 0 || !Number.isFinite(aspect)) return { x: 0, y: 0, width, height };
  const cropWidth = Math.max(1, Math.round(Math.min(width, height * aspect)));
  const cropHeight = Math.max(1, Math.round(Math.min(height, width / aspect)));
  return {
    x: Math.floor((width - cropWidth) / 2),
    y: Math.floor((height - cropHeight) / 2),
    width: cropWidth,
    height: cropHeight,
  };
}
