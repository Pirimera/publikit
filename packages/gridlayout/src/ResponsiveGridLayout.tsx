'use client';

import { useCallback, useImperativeHandle, useMemo, useRef, useState, type ReactNode } from 'react';
import type { ChangeDetails } from '@ui-sdk/core';
import { addItem, removeItem } from './core/change';
import { verticalCompactor } from './core/compact';
import {
  DEFAULT_GRID_LAYOUT_BREAKPOINTS,
  DEFAULT_GRID_LAYOUT_COLS,
  layoutAt,
  mapLayouts,
  type GridLayoutBreakpoint,
  type GridLayoutBreakpoints,
  type GridLayoutPerBreakpoint,
  type GridLayoutValues,
} from './core/breakpoints';
import type { GridLayoutValue } from './core/types';
import { GridLayout, type GridLayoutProps } from './GridLayout';
import type { GridLayoutReason } from './grid-layout-primitive';
import { useGridLayoutBreakpoint, type UseGridLayoutBreakpointOptions } from './use-grid-layout-breakpoint';

type Gap = number | readonly [number, number];

/** What a responsive grid shows now. */
export type ResponsiveGridLayoutState<Name extends string = GridLayoutBreakpoint> = {
  breakpoint: Name;
  cols: number;
  /** The layout at this breakpoint, its own or one made from another. */
  layout: GridLayoutValue;
};

export type ResponsiveGridLayoutProps<Name extends string = GridLayoutBreakpoint> = Omit<
  GridLayoutProps,
  'value' | 'defaultValue' | 'onValueChange' | 'cols' | 'rowHeight' | 'gap' | 'children'
> &
  UseGridLayoutBreakpointOptions<Name> & {
    /** The layout of each breakpoint. One that is missing is made from the others. Pass it with `onValueChange` to control it. */
    value?: GridLayoutValues<Name>;
    defaultValue?: GridLayoutValues<Name>;
    /**
     * Runs once when a move or a resize ends, with every layout. Only the one
     * at `breakpoint` changed, except that an item that comes or goes does so
     * in all of them. A change of width never runs it.
     */
    onValueChange?: (
      value: GridLayoutValues<Name>,
      details: ChangeDetails<GridLayoutReason> & { item: string; breakpoint: Name },
    ) => void;
    /** Columns, or columns at each breakpoint. Defaults to `DEFAULT_GRID_LAYOUT_COLS`. Pass it with your own `breakpoints`. */
    cols?: GridLayoutPerBreakpoint<Name, number>;
    /** The height of a row in pixels, or one at each breakpoint. Defaults to 150. */
    rowHeight?: GridLayoutPerBreakpoint<Name, number>;
    /** Pixels between items, or between columns and between rows, or either at each breakpoint. Defaults to 10. */
    gap?: GridLayoutPerBreakpoint<Name, Gap>;
    /** `GridLayoutItem`s, or a function that gets the layout they are in, to render them in its order. */
    children?: ReactNode | ((state: ResponsiveGridLayoutState<Name>) => ReactNode);
  };

/** The value at a breakpoint of what may be one value for all of them. */
function pick<Name extends string, Value>(
  value: GridLayoutPerBreakpoint<Name, Value> | undefined,
  breakpoint: Name,
): Value | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Readonly<Record<Name, Value>>)[breakpoint]
    : (value as Value | undefined);
}

/**
 * A `GridLayout` with a layout and a number of columns for each width of the
 * grid. A width nobody arranged yet shows the layout of the next wider one,
 * and gets its own when somebody moves something there.
 */
function ResponsiveGridLayout<Name extends string = GridLayoutBreakpoint>({
  ref,
  value,
  defaultValue,
  onValueChange,
  breakpoints = DEFAULT_GRID_LAYOUT_BREAKPOINTS as unknown as GridLayoutBreakpoints<Name>,
  breakpoint: fixed,
  defaultBreakpoint,
  onBreakpointChange,
  onWidthChange,
  cols: colsAt = DEFAULT_GRID_LAYOUT_COLS as unknown as Readonly<Record<Name, number>>,
  rowHeight,
  gap,
  compactor,
  maxRows,
  children,
  ...props
}: ResponsiveGridLayoutProps<Name>) {
  const [own, setOwn] = useState(() => defaultValue ?? ({} as GridLayoutValues<Name>));
  const layouts = value ?? own;
  const { ref: measureRef, breakpoint } = useGridLayoutBreakpoint({
    breakpoints,
    breakpoint: fixed,
    defaultBreakpoint,
    onBreakpointChange,
    onWidthChange,
  });
  const root = useRef<HTMLDivElement | null>(null);
  const setRoot = useCallback(
    (el: HTMLDivElement | null) => {
      root.current = el;
      measureRef(el);
    },
    [measureRef],
  );
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const cols = pick(colsAt, breakpoint) ?? 12;
  const layout = useMemo(
    () => layoutAt(layouts, breakpoint, { breakpoints, cols, compactor, maxRows }),
    [layouts, breakpoint, breakpoints, cols, compactor, maxRows],
  );
  return (
    <GridLayout
      {...props}
      ref={setRoot}
      value={layout}
      onValueChange={(changed, details) => {
        const come = changed.find((entry) => entry.i === details.item);
        const stays = layout.some((entry) => entry.i === details.item) && come !== undefined;
        const others = stays
          ? layouts
          : mapLayouts(layouts, (other, name) => {
              const options = { cols: pick(colsAt, name) ?? 12, compactor: compactor ?? verticalCompactor, maxRows };
              if (!come) return removeItem(other, details.item, options);
              const { x: _x, y: _y, ...item } = come;
              return addItem(other, item, options);
            });
        const next = { ...others, [breakpoint]: changed };
        // Added to the same object, whose `cancel` and `canceled` belong together.
        const all = Object.assign(details, { breakpoint });
        onValueChange?.(next, all);
        if (value === undefined && !all.canceled) setOwn(next);
      }}
      cols={cols}
      rowHeight={pick(rowHeight, breakpoint)}
      gap={pick(gap, breakpoint)}
      compactor={compactor}
      maxRows={maxRows}
    >
      {typeof children === 'function' ? children({ breakpoint, cols, layout }) : children}
    </GridLayout>
  );
}

export { ResponsiveGridLayout };
