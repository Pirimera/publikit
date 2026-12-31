/**
 * An edge or corner a resize handle drags. `e` is the end of the row and `w`
 * its start, so they swap sides in a right to left grid.
 */
export type GridLayoutAxis = 'n' | 'e' | 's' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

/** Where an item sits and how big it is, in whole columns and rows from 0. */
export type GridLayoutBox = { x: number; y: number; w: number; h: number };

/**
 * One item of a layout. Plain data that survives JSON, with the field names
 * react-grid-layout saves.
 */
export type GridLayoutEntry = GridLayoutBox & {
  /** The item's key: the `value` of its `GridLayoutItem`. */
  i: string;
  minW?: number;
  maxW?: number;
  minH?: number;
  maxH?: number;
  /** Stays where it is. Others move around it. */
  static?: boolean;
  /** Whether this item moves, whatever the grid says. */
  isDraggable?: boolean;
  /** Whether this item resizes, whatever the grid says. */
  isResizable?: boolean;
  /** Keeps this item within the rows the grid shows while it moves. */
  isBounded?: boolean;
  /** The handles of this item, in place of the grid's. */
  resizeHandles?: readonly GridLayoutAxis[];
};

export type GridLayoutValue = readonly GridLayoutEntry[];

/** How items close up after a change. `null` leaves them where they are. */
export type GridLayoutCompaction = 'vertical' | 'horizontal' | 'wrap' | null;

export type GridLayoutCompactor = {
  /** The direction items close up in, which also decides how a moved item pushes others. */
  readonly type: GridLayoutCompaction;
  /** Items may lie over each other, so none is pushed. */
  readonly allowOverlap?: boolean;
  /** Refuses a move onto another item instead of pushing it. */
  readonly preventCollision?: boolean;
  /** Returns the layout closed up. Must not change the one it gets, nor the order of its items. */
  compact: (layout: GridLayoutValue, cols: number) => GridLayoutValue;
};

/** The grid's measures a constraint can read, in CSS pixels unless noted. */
export type GridLayoutMetrics = {
  /** Columns. */
  cols: number;
  /** Rows an item may reach. `Infinity` without a limit. */
  maxRows: number;
  rowHeight: number;
  /** Between columns, then between rows. */
  gap: readonly [number, number];
  /** The grid's inner size. 0 before it is measured. */
  width: number;
  height: number;
  /** Every item where it was when the move or the resize started. */
  layout: GridLayoutValue;
};

/** Limits where an item goes or how big it gets. Runs on every step of a move or a resize. */
export type GridLayoutConstraint = {
  position?: (
    item: GridLayoutEntry,
    to: { x: number; y: number },
    metrics: GridLayoutMetrics,
  ) => { x: number; y: number };
  size?: (
    item: GridLayoutEntry,
    to: { w: number; h: number },
    axis: GridLayoutAxis,
    metrics: GridLayoutMetrics,
  ) => { w: number; h: number };
};
