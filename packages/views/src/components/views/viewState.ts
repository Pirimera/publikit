export interface TableSortState {
  field: string;
  direction: 'asc' | 'desc';
}

export type ViewDensity = 'compact' | 'regular';

/**
 * The layout a host can store and restore: sort, columns, grouping, density.
 * Persistence stays in the host.
 */
export interface ViewState {
  sort: TableSortState[];
  columns: string[];
  columnWidths: Record<string, number>;
  density: ViewDensity;
  /** Host group id, such as `date`. `null` is no grouping. */
  groupBy: string | null;
  collapsedGroups: string[];
  collapsedColumns: string[];
}

export const EMPTY_VIEW_STATE: ViewState = {
  sort: [],
  columns: [],
  columnWidths: {},
  density: 'regular',
  groupBy: null,
  collapsedGroups: [],
  collapsedColumns: [],
};
