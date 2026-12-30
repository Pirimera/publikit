/**
 * @publikit/gridlayout/core — the layout rules on their own, without React or
 * a DOM. Every function returns a new layout and leaves its input alone.
 *
 * @packageDocumentation
 */

export {
  arrangeLayout,
  moveItem,
  resizeItem,
  addItem,
  removeItem,
  type GridLayoutChangeOptions,
} from './change';
export {
  verticalCompactor,
  horizontalCompactor,
  wrapCompactor,
  freeCompactor,
  overlapCompactor,
} from './compact';
export { aspectRatio, containerBounds, maxSize, minSize, snapToCells } from './constraints';
export { fitLayout, layoutRows, overlaps, readingOrder, sortLayout } from './geometry';
export { cellsToPixels, pixelsToCells, type GridLayoutPixels, type GridLayoutTracks } from './pixels';
export type {
  GridLayoutAxis,
  GridLayoutBox,
  GridLayoutCompaction,
  GridLayoutCompactor,
  GridLayoutConstraint,
  GridLayoutEntry,
  GridLayoutMetrics,
  GridLayoutValue,
} from './types';
