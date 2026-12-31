import { arrangeLayout } from './change';
import { verticalCompactor } from './compact';
import { sortLayout } from './geometry';
import type { GridLayoutCompactor, GridLayoutValue } from './types';

/** The names of the breakpoints a grid has unless it gets its own, the ones react-grid-layout uses. */
export type GridLayoutBreakpoint = 'lg' | 'md' | 'sm' | 'xs' | 'xxs';

/** For each breakpoint, the width in pixels a grid has to be wider than. */
export type GridLayoutBreakpoints<Name extends string = GridLayoutBreakpoint> = Readonly<Record<Name, number>>;

/** A layout for each breakpoint. One that is missing follows the others. */
export type GridLayoutValues<Name extends string = GridLayoutBreakpoint> = Readonly<
  Partial<Record<Name, GridLayoutValue>>
>;

/** One value for every breakpoint, or one for each. */
export type GridLayoutPerBreakpoint<Name extends string, Value> = Value | Readonly<Record<Name, Value>>;

export const DEFAULT_GRID_LAYOUT_BREAKPOINTS: GridLayoutBreakpoints = { lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 };
export const DEFAULT_GRID_LAYOUT_COLS: Readonly<Record<GridLayoutBreakpoint, number>> = {
  lg: 12,
  md: 10,
  sm: 6,
  xs: 4,
  xxs: 2,
};

/** The names, narrowest first. */
function byWidth<Name extends string>(breakpoints: GridLayoutBreakpoints<Name>): Name[] {
  return (Object.keys(breakpoints) as Name[]).sort((a, b) => breakpoints[a] - breakpoints[b]);
}

/** The breakpoint of a grid that is `width` pixels wide: the widest one it is wider than, else the narrowest. */
export function breakpointAt<Name extends string>(width: number, breakpoints: GridLayoutBreakpoints<Name>): Name {
  const names = byWidth(breakpoints);
  return names.filter((name) => width > breakpoints[name]).pop() ?? names[0];
}

export type GridLayoutAtOptions<Name extends string> = {
  breakpoints: GridLayoutBreakpoints<Name>;
  /** The columns the grid has at the breakpoint, or at each one. */
  cols: GridLayoutPerBreakpoint<Name, number>;
  /** Defaults to `verticalCompactor`. */
  compactor?: GridLayoutCompactor;
  /** Rows an item may reach. Defaults to no limit. */
  maxRows?: number;
};

/**
 * The layout a grid shows at a breakpoint. Without one of its own it comes
 * from the next wider breakpoint that has one, else from the next narrower:
 * items keep their size and order, and move in from the edge.
 */
export function layoutAt<Name extends string>(
  layouts: GridLayoutValues<Name>,
  breakpoint: Name,
  { breakpoints, cols: given, compactor = verticalCompactor, maxRows }: GridLayoutAtOptions<Name>,
): GridLayoutValue {
  const options = { cols: typeof given === 'number' ? given : given[breakpoint], compactor, maxRows };
  const own = layouts[breakpoint];
  if (own) return arrangeLayout(own, options);
  const names = byWidth(breakpoints);
  const at = names.indexOf(breakpoint);
  // The wider ones, nearest first, then the narrower ones.
  const source = [...names.slice(at + 1), ...names.slice(0, Math.max(at, 0)).reverse()].find((name) => layouts[name]);
  // Side by side becomes one below the other. In the order they read, whatever order they were saved in.
  return arrangeLayout(sortLayout((source && layouts[source]) ?? []), options);
}

/** Every layout changed by one function, like adding an item to all of them. Missing ones stay missing. */
export function mapLayouts<Name extends string>(
  layouts: GridLayoutValues<Name>,
  change: (layout: GridLayoutValue, breakpoint: Name) => GridLayoutValue,
): GridLayoutValues<Name> {
  const next: Partial<Record<Name, GridLayoutValue>> = {};
  for (const name of Object.keys(layouts) as Name[]) {
    const layout = layouts[name];
    if (layout) next[name] = change(layout, name);
  }
  return next;
}
