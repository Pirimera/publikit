/**
 * @publikit/gridlayout — items on a grid that people move and resize.
 *
 * The layout is plain data the host keeps. The rules that move it are in
 * `@publikit/gridlayout/core`, without React.
 *
 * @packageDocumentation
 */

export {
  GridLayout,
  GridLayoutItem,
  GridLayoutHandle,
  GridLayoutResizer,
  GridLayoutPlaceholder,
  type GridLayoutProps,
  type GridLayoutItemProps,
  type GridLayoutHandleProps,
  type GridLayoutResizerProps,
  type GridLayoutPlaceholderProps,
} from './GridLayout';
export {
  ResponsiveGridLayout,
  type ResponsiveGridLayoutProps,
  type ResponsiveGridLayoutState,
} from './ResponsiveGridLayout';
export { useGridLayoutBreakpoint, type UseGridLayoutBreakpointOptions } from './use-grid-layout-breakpoint';
export { DEFAULT_GRID_LAYOUT_LABELS, type GridLayoutLabels } from './labels';
export type { GridLayoutDraft, GridLayoutReason } from './grid-layout-primitive';
export * from './core';
