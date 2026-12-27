export interface KanbanBoardLabels {
  loading: string;
  emptyColumn: string;
  addItem: string;
  addToColumn: (column: string) => string;
  /** Screen-reader announcement when a drag picks a card up. */
  cardGrabbed: (card: string, column: string, position: number, total: number) => string;
  /** Screen-reader announcement for each place the dragged card passes. */
  cardMoved: (card: string, column: string, position: number, total: number) => string;
  /** Screen-reader announcement when the card is dropped. */
  cardDropped: (card: string, column: string, position: number, total: number) => string;
  /** Screen-reader announcement when the drag is cancelled. */
  cardCancelled: (card: string) => string;
  collapseColumn: (column: string) => string;
  expandColumn: (column: string) => string;
  overLimit: (count: number, limit: number) => string;
}

export const DEFAULT_KANBAN_LABELS: KanbanBoardLabels = {
  loading: 'Loading…',
  emptyColumn: 'No items',
  addItem: 'Add item',
  addToColumn: (column) => `Add item to ${column}`,
  cardGrabbed: (card, column, position, total) =>
    `Picked up ${card} in ${column}, position ${position} of ${total}.`,
  cardMoved: (card, column, position, total) => `${card} is in ${column}, position ${position} of ${total}.`,
  cardDropped: (card, column, position, total) =>
    `Dropped ${card} in ${column}, position ${position} of ${total}.`,
  cardCancelled: (card) => `Moving ${card} was cancelled.`,
  collapseColumn: (column) => `Collapse ${column}`,
  expandColumn: (column) => `Expand ${column}`,
  overLimit: (count, limit) => `${count} of ${limit}`,
};
