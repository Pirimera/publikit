import { useMediaQuery } from '@publikit/hooks';

/**
 * Responsive grid classes shared by card grids and their skeletons:
 * 1 column on mobile, growing to `count` columns at `xl`.
 */
export const GRID_COLUMN_CLASSES = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
  5: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5',
  6: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6',
} as const;

export const GRID_GAP_CLASSES = {
  sm: 'gap-2',
  md: 'gap-4',
  lg: 'gap-6',
} as const;

export type GridColumnCount = keyof typeof GRID_COLUMN_CLASSES;
export type GridGapSize = keyof typeof GRID_GAP_CLASSES;

/** Clamp any number to a supported column count (falls back to 4). */
export function toGridColumnCount(columns: number | undefined): GridColumnCount {
  return typeof columns === 'number' && columns >= 1 && columns <= 6
    ? (Math.round(columns) as GridColumnCount)
    : 4;
}

type GridBreakpoint = 'base' | 'sm' | 'lg' | 'xl';

/** Columns shown from each breakpoint up, mirroring `GRID_COLUMN_CLASSES`. */
export const GRID_COLUMN_STEPS: Record<GridColumnCount, ReadonlyArray<readonly [GridBreakpoint, GridColumnCount]>> = {
  1: [['base', 1]],
  2: [['base', 1], ['sm', 2]],
  3: [['base', 1], ['sm', 2], ['lg', 3]],
  4: [['base', 1], ['sm', 2], ['lg', 3], ['xl', 4]],
  5: [['base', 1], ['sm', 2], ['lg', 3], ['xl', 5]],
  6: [['base', 1], ['sm', 2], ['lg', 3], ['xl', 6]],
};

export function gridColumnCount(max: GridColumnCount, matches: Record<Exclude<GridBreakpoint, 'base'>, boolean>) {
  let count: GridColumnCount = 1;
  for (const [breakpoint, columns] of GRID_COLUMN_STEPS[max]) {
    if (breakpoint === 'base' || matches[breakpoint]) count = columns;
  }
  return count;
}

/** Number of records in one measured row at the default Tailwind breakpoints. */
export function useGridColumnCount(max: GridColumnCount): GridColumnCount {
  const sm = useMediaQuery('(min-width: 40rem)');
  const lg = useMediaQuery('(min-width: 64rem)');
  const xl = useMediaQuery('(min-width: 80rem)');
  return gridColumnCount(max, { sm, lg, xl });
}
