import type { ReactNode } from 'react';
import type { ItemControlProps } from '@publikit/ui';

export interface InfiniteScrollConfig {
  /** Return the fetch promise to handle rejections here, or report failure via isFetchNextPageError. */
  onLoadMore?: () => void | Promise<unknown>;
  /** Pauses automatic loading until the user retries. */
  isFetchNextPageError?: boolean;
  errorLabel?: string;
  retryLabel?: string;
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
  enabled?: boolean;
}

/** Empty client-side results can still have another server page. */
export function canLoadPage(config?: InfiniteScrollConfig) {
  return config?.enabled !== false && (!!config?.isFetchingNextPage ||
    (!!config?.onLoadMore && !!(config.hasNextPage || config.isFetchNextPageError)));
}

/**
 * Handed to `renderItem`. The view never wraps an item in a clickable element:
 * the item binds `onSelect` to its own control (a `StretchedButton` around the
 * title), spreads `controlProps` on it and paints `selected`.
 */
export interface ViewItemState {
  selected: boolean;
  /** Set when the view is in multi-select and this item is in the selection. */
  checked?: boolean;
  /** Opens the item, or toggles it when only multi-selection is enabled. */
  onSelect?: () => void;
  controlProps?: ItemControlProps;
}

export interface BaseViewProps<T extends { id: string } = { id: string }> {
  items: T[];
  renderItem: (item: T, state: ViewItemState) => ReactNode;
  onItemSelect?: (item: T) => void;
  selectedItemId?: string | null;
  emptyMessage?: string;
  emptyIcon?: ReactNode;
  loading?: boolean;
  className?: string;
  onRefresh?: () => Promise<void>;
  infiniteScroll?: InfiniteScrollConfig;
  /** Host control rendered at the top of the view (for example a sync pill). */
  syncSlot?: ReactNode;
  /**
   * Multi-select. Opening an item preserves the checked ids. Without an open action,
   * use the checkbox or press the card to toggle it. Shift extends a range,
   * Ctrl or ⌘ toggles one, and Ctrl or ⌘ A selects every visible item.
   */
  selection?: ViewSelectionProps;
}

export interface ViewSelectionProps {
  selectedIds: readonly string[];
  onSelectionChange: (ids: string[]) => void;
}
