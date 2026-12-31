import { useEffectEvent, useLayoutEffect, useRef, useState, type RefCallback } from 'react';
import {
  breakpointAt,
  DEFAULT_GRID_LAYOUT_BREAKPOINTS,
  type GridLayoutBreakpoint,
  type GridLayoutBreakpoints,
} from './core/breakpoints';

export type UseGridLayoutBreakpointOptions<Name extends string = GridLayoutBreakpoint> = {
  /**
   * The width in pixels a grid has to be wider than, for each breakpoint.
   * Defaults to `DEFAULT_GRID_LAYOUT_BREAKPOINTS`.
   */
  breakpoints?: GridLayoutBreakpoints<Name>;
  /** Uses this breakpoint whatever the width is. */
  breakpoint?: Name;
  /** The breakpoint before the grid is measured, so also on the server. Defaults to the widest. */
  defaultBreakpoint?: Name;
  /** Runs when the width calls for another breakpoint, also when the first measure does. */
  onBreakpointChange?: (breakpoint: Name) => void;
  /** Runs with the width in pixels when the grid is first measured and on each change. */
  onWidthChange?: (width: number) => void;
};

/**
 * Follows the width of an element, not of the window, and says which
 * breakpoint it is at. The first measure happens before the browser paints.
 * While the element is hidden it keeps the breakpoint it had.
 */
export function useGridLayoutBreakpoint<Name extends string = GridLayoutBreakpoint>({
  // Only a grid without breakpoints of its own gets these, and then Name is their names.
  breakpoints = DEFAULT_GRID_LAYOUT_BREAKPOINTS as unknown as GridLayoutBreakpoints<Name>,
  breakpoint,
  defaultBreakpoint,
  onBreakpointChange,
  onWidthChange,
}: UseGridLayoutBreakpointOptions<Name> = {}): { ref: RefCallback<HTMLElement>; breakpoint: Name } {
  const [measured, setMeasured] = useState<Name>(
    () => breakpoint ?? defaultBreakpoint ?? breakpointAt(Infinity, breakpoints),
  );
  const [element, ref] = useState<HTMLElement | null>(null);
  const seen = useRef({ width: 0, breakpoint: measured });

  const measure = useEffectEvent((el: HTMLElement) => {
    const width = el.offsetWidth;
    if (width === 0) return;
    if (width !== seen.current.width) {
      seen.current.width = width;
      onWidthChange?.(width);
    }
    const next = breakpointAt(width, breakpoints);
    if (next === seen.current.breakpoint) return;
    seen.current.breakpoint = next;
    setMeasured(next);
    onBreakpointChange?.(next);
  });

  // By content, so breakpoints written inline don't measure on every render.
  const key = JSON.stringify(breakpoints);
  useLayoutEffect(() => {
    if (!element) return undefined;
    measure(element);
    const observer = new ResizeObserver(() => measure(element));
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, key]);

  return { ref, breakpoint: breakpoint ?? measured };
}
