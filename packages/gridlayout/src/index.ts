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
  GridLayoutBackground,
  type GridLayoutProps,
  type GridLayoutItemProps,
  type GridLayoutHandleProps,
  type GridLayoutResizerProps,
  type GridLayoutPlaceholderProps,
  type GridLayoutBackgroundProps,
} from './GridLayout';
export {
  ResponsiveGridLayout,
  type ResponsiveGridLayoutProps,
  type ResponsiveGridLayoutState,
} from './ResponsiveGridLayout';
export {
  GridLayoutGroup,
  GridLayoutSource,
  type GridLayoutGroupProps,
  type GridLayoutSourceProps,
} from './GridLayoutGroup';
export type { GridLayoutTransfer } from './group';
export type { GridLayoutNewItem } from './grid-layout-source-primitive';
export { useGridLayoutBreakpoint, type UseGridLayoutBreakpointOptions } from './use-grid-layout-breakpoint';
export { DEFAULT_GRID_LAYOUT_LABELS, type GridLayoutLabels } from './labels';
export type { GridLayoutDraft, GridLayoutReason } from './grid-layout-primitive';
export * from './core';
