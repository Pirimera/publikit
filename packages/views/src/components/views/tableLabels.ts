export interface TableViewLabels {
  loading: string;
  loadingMore: string;
  noItems: string;
  columns: string;
  table: string;
  selectAll: string;
  selectRow: string;
  density: string;
  densityCompact: string;
  densityRegular: string;
  collapseGroup: string;
  expandGroup: string;
}

export const DEFAULT_TABLE_LABELS: TableViewLabels = {
  loading: 'Loading…',
  loadingMore: 'Loading more…',
  noItems: 'No items found',
  columns: 'Columns',
  table: 'Table',
  selectAll: 'Select all rows',
  selectRow: 'Select row',
  density: 'Density',
  densityCompact: 'Compact',
  densityRegular: 'Regular',
  collapseGroup: 'Collapse group',
  expandGroup: 'Expand group',
};
