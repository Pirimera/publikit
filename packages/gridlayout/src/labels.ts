import type { GridLayoutMessage } from './grid-layout-primitive';

/** The words the grid adds for screen readers. Columns and rows count from 1. */
export type GridLayoutLabels = {
  /** Names the button that picks an item up. */
  move: (item: string) => string;
  /** Names the control that resizes an item. */
  resize: (item: string) => string;
  /** Read with each move button. */
  moveInstructions: string;
  /** Read after `moveInstructions` where there are other grids to go to. */
  transferInstructions: string;
  /** Read with each resize control. */
  resizeInstructions: string;
  grabbed: (item: string, column: number, row: number) => string;
  moved: (item: string, column: number, row: number) => string;
  dropped: (item: string, column: number, row: number) => string;
  cancelled: (item: string, column: number, row: number) => string;
  resized: (item: string, columns: number, rows: number) => string;
  /** An item came into another grid, or back into its own. */
  entered: (item: string, grid: string, column: number, row: number) => string;
  /** An item from a `GridLayoutSource` was picked up, and has no grid to go to. */
  noGrid: (item: string) => string;
  /** An item from a `GridLayoutSource` was let go outside every grid. */
  putBack: (item: string) => string;
  /** A key asked for more than the grid allows. */
  edge: (item: string) => string;
};

export const DEFAULT_GRID_LAYOUT_LABELS: GridLayoutLabels = {
  move: (item) => `Move ${item}`,
  resize: (item) => `Resize ${item}`,
  moveInstructions:
    'Press Space or Enter to pick up. Use the arrow keys to move, Space or Enter to drop, and Escape to cancel.',
  transferInstructions: 'Page Up and Page Down take it to another grid.',
  resizeInstructions: 'Use the arrow keys to resize.',
  grabbed: (item, column, row) => `Picked up ${item}, column ${column}, row ${row}.`,
  moved: (item, column, row) => `${item}, column ${column}, row ${row}.`,
  dropped: (item, column, row) => `Dropped ${item} at column ${column}, row ${row}.`,
  cancelled: (item, column, row) => `${item} is back at column ${column}, row ${row}.`,
  resized: (item, columns, rows) =>
    `${item}, ${columns} ${columns === 1 ? 'column' : 'columns'} wide, ${rows} ${rows === 1 ? 'row' : 'rows'} high.`,
  entered: (item, grid, column, row) => `${item} is in ${grid}, column ${column}, row ${row}.`,
  noGrid: (item) => `No grid has room for ${item}.`,
  putBack: (item) => `${item} was put back.`,
  edge: (item) => `${item} can’t go further.`,
};

/** The text for what happened, in the host's words. */
export function messageFrom(labels: GridLayoutLabels) {
  return ({ type, label, grid, column, row, columns, rows }: GridLayoutMessage): string => {
    switch (type) {
      case 'grab':
        return labels.grabbed(label, column, row);
      case 'move':
        return labels.moved(label, column, row);
      case 'drop':
        return labels.dropped(label, column, row);
      case 'cancel':
        return labels.cancelled(label, column, row);
      case 'resize':
        return labels.resized(label, columns, rows);
      case 'enter':
        return labels.entered(label, grid ?? '', column, row);
      case 'edge':
        return labels.edge(label);
      default: {
        const unhandled: never = type;
        return unhandled;
      }
    }
  };
}
