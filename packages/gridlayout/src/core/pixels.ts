import { clamp } from './geometry';
import type { GridLayoutBox, GridLayoutMetrics } from './types';

/** The measures that turn cells into pixels. */
export type GridLayoutTracks = Pick<GridLayoutMetrics, 'cols' | 'rowHeight' | 'gap' | 'width'>;

/** A box in CSS pixels, from the grid's top corner where rows start. */
export type GridLayoutPixels = { x: number; y: number; width: number; height: number };

/** The width of one column in pixels. */
export function columnWidth({ width, cols, gap }: Pick<GridLayoutTracks, 'width' | 'cols' | 'gap'>): number {
  return (width + gap[0]) / cols - gap[0];
}

/** Where a box of cells is on the grid, in pixels. `x` counts from the right in a right to left grid. */
export function cellsToPixels({ x, y, w, h }: GridLayoutBox, tracks: GridLayoutTracks): GridLayoutPixels {
  const [gapX, gapY] = tracks.gap;
  const pitchX = columnWidth(tracks) + gapX;
  const pitchY = tracks.rowHeight + gapY;
  return { x: x * pitchX, y: y * pitchY, width: w * pitchX - gapX, height: h * pitchY - gapY };
}

/** The cells nearest to a box in pixels, inside the grid's columns. */
export function pixelsToCells({ x, y, width, height }: GridLayoutPixels, tracks: GridLayoutTracks): GridLayoutBox {
  const [gapX, gapY] = tracks.gap;
  const cells = (pixels: number, pitch: number) => (pitch > 0 ? Math.round(pixels / pitch) : 0);
  const pitchX = columnWidth(tracks) + gapX;
  const pitchY = tracks.rowHeight + gapY;
  const w = clamp(cells(width + gapX, pitchX), 1, tracks.cols);
  return {
    x: clamp(cells(x, pitchX), 0, tracks.cols - w),
    y: Math.max(0, cells(y, pitchY)),
    w,
    h: Math.max(1, cells(height + gapY, pitchY)),
  };
}
