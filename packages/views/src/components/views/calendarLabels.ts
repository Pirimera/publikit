export interface CalendarViewLabels {
  loading: string;
  loadingMore: string;
  noItems: string;
  items: string;
  showAll: string;
  /** Heading of the selected day's item list. */
  day: (date: Date) => string;
  today: string;
  previous: string;
  next: string;
  month: (date: Date) => string;
  weekday: (date: Date) => string;
}

export const DEFAULT_CALENDAR_LABELS: CalendarViewLabels = {
  loading: 'Loading…',
  loadingMore: 'Loading more…',
  noItems: 'No items found',
  items: 'Items',
  showAll: 'Show all',
  day: (date) => date.toLocaleDateString('en', { dateStyle: 'long' }),
  today: 'Today',
  previous: 'Previous',
  next: 'Next',
  month: (date) => date.toLocaleDateString('en', { month: 'long', year: 'numeric' }),
  weekday: (date) => date.toLocaleDateString('en', { weekday: 'short' }),
};
