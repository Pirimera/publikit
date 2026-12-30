import type { GridLayoutBox, GridLayoutCompaction, GridLayoutEntry, GridLayoutValue } from './types';

/** The furthest row a saved layout can ask for, so bad data can't make an endless page. */
export const MAX_ROWS = 10_000;

export const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

/** Whether two boxes share a cell. */
export function overlaps(a: GridLayoutBox, b: GridLayoutBox): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/** How many rows the layout takes. */
export function layoutRows(layout: GridLayoutValue): number {
  return layout.reduce((rows, item) => Math.max(rows, item.y + item.h), 0);
}

const byRow = (a: GridLayoutBox, b: GridLayoutBox) => a.y - b.y || a.x - b.x;
const byColumn = (a: GridLayoutBox, b: GridLayoutBox) => a.x - b.x || a.y - b.y;

/** The items in the order `type` closes them up: column by column for `horizontal`, else row by row. */
export function sortLayout<Item extends GridLayoutBox>(
  layout: readonly Item[],
  type: GridLayoutCompaction = 'vertical',
): Item[] {
  return type === null ? [...layout] : [...layout].sort(type === 'horizontal' ? byColumn : byRow);
}

/** The keys of the items the way a page is read, to render them in the order they show. */
export function readingOrder(layout: GridLayoutValue): string[] {
  return sortLayout(layout).map((item) => item.i);
}

const whole = (value: unknown, fallback: number): number =>
  typeof value === 'number' && !Number.isNaN(value) ? Math.round(clamp(value, -MAX_ROWS, MAX_ROWS)) : fallback;

/**
 * The layout with every item on whole cells inside the grid, for data from
 * storage or a grid with fewer columns. Items that were fine stay the same
 * objects. A key that repeats keeps its first item.
 */
export function fitLayout(layout: GridLayoutValue, cols: number, maxRows = Infinity): GridLayoutValue {
  const rows = Math.min(maxRows, MAX_ROWS);
  const seen = new Set<string>();
  const fitted: GridLayoutEntry[] = [];
  for (const item of layout) {
    if (seen.has(item.i)) continue;
    seen.add(item.i);
    const w = clamp(whole(item.w, 1), 1, cols);
    const h = clamp(whole(item.h, 1), 1, rows);
    const x = clamp(whole(item.x, 0), 0, cols - w);
    const y = clamp(whole(item.y, 0), 0, rows - h);
    fitted.push(x === item.x && y === item.y && w === item.w && h === item.h ? item : { ...item, x, y, w, h });
  }
  return fitted.length === layout.length && fitted.every((item, index) => item === layout[index]) ? layout : fitted;
}

/** Whether two layouts put the same items in the same cells. */
export function samePlaces(a: GridLayoutValue, b: GridLayoutValue): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  return a.every((item, index) => {
    const other = b[index];
    return item.i === other.i && item.x === other.x && item.y === other.y && item.w === other.w && item.h === other.h;
  });
}
