export interface InboxViewLabels {
  loading: string;
  loadingMore: string;
  noItems: string;
  /** Group heading for a `dateGroupId` key (`today`, `this-week`, …) or a category value. */
  group: (key: string) => string;
  list: string;
  preview: string;
  selectToPreview: string;
  collapseGroup: string;
  expandGroup: string;
}

/** English names of the keys `dateGroupId` returns, plus the common category fallbacks. */
const DEFAULT_GROUP_NAMES: Record<string, string> = {
  upcoming: 'Upcoming',
  today: 'Today',
  yesterday: 'Yesterday',
  'this-week': 'This week',
  'this-month': 'This month',
  older: 'Older',
  undated: 'No date',
  uncategorized: 'Uncategorized',
  all: 'All',
};

export const DEFAULT_INBOX_LABELS: InboxViewLabels = {
  loading: 'Loading…',
  loadingMore: 'Loading more…',
  noItems: 'No items found',
  /** Known `dateGroupId` keys get English names; category keys show as-is. */
  group: (key) => DEFAULT_GROUP_NAMES[key] ?? key,
  list: 'Items',
  preview: 'Item preview',
  selectToPreview: 'Select an item to preview',
  collapseGroup: 'Collapse group',
  expandGroup: 'Expand group',
};
