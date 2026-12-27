export interface ListViewLabels {
  loading: string;
  loadingMore: string;
  noItems: string;
  collapseGroup: string;
  expandGroup: string;
}

export const DEFAULT_LIST_LABELS: ListViewLabels = {
  loading: 'Loading…',
  loadingMore: 'Loading more…',
  noItems: 'No items found',
  collapseGroup: 'Collapse group',
  expandGroup: 'Expand group',
};
