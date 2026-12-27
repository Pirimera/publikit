import { cn } from '@publikit/utils';
import { EmptyState, LoadingState, GRID_COLUMN_CLASSES, useGridColumnCount, type GridColumnCount, type GridGapSize } from '@publikit/ui';
import type { BaseViewProps } from './viewProps';
import { DEFAULT_CARD_LABELS, type CardViewLabels } from './cardLabels';
import { canLoadPage } from './viewProps';
import { ViewScrollFrame } from './ViewScrollFrame';
import { ViewSelectionScope } from './ViewSelection';
import { useFocusedItem, viewItemState } from './viewItemState';
import type { ViewSelectionController } from './view-selection-primitive';

/** Horizontal gap inside the row, and the same gap under it so the next row clears it. */
const ROW_GAP: Record<GridGapSize, string> = {
  sm: 'gap-2 pb-2',
  md: 'gap-4 pb-4',
  lg: 'gap-6 pb-6',
};

export interface CardViewProps<T extends { id: string }> extends BaseViewProps<T> {
  /**
   * Most columns, reached at the widest breakpoint; narrower screens show fewer
   * (see `GRID_COLUMN_CLASSES` in `@publikit/ui`). Default 4.
   */
  columns?: GridColumnCount;
  gap?: GridGapSize;
  labels?: Partial<CardViewLabels>;
}

export function CardView<T extends { id: string }>({
  items,
  renderItem,
  onItemSelect,
  selectedItemId,
  emptyMessage,
  emptyIcon,
  loading = false,
  className,
  columns = 4,
  gap = 'md',
  onRefresh,
  infiniteScroll,
  syncSlot,
  labels: labelsProp,
  selection,
}: CardViewProps<T>) {
  const labels = labelsProp ? { ...DEFAULT_CARD_LABELS, ...labelsProp } : DEFAULT_CARD_LABELS;
  const perRow = useGridColumnCount(columns);
  const itemIds = items.map((item) => item.id);
  const { focusedId, step } = useFocusedItem(itemIds);

  if (loading) {
    return <LoadingState variant="grid" columns={columns} className={className} label={labels.loading} />;
  }

  if (items.length === 0 && !canLoadPage(infiniteScroll)) {
    return <EmptyState message={emptyMessage || labels.noItems} icon={emptyIcon} className={className} />;
  }

  const rowCount = Math.ceil(items.length / perRow);
  const selectedIndex = selectedItemId ? items.findIndex((item) => item.id === selectedItemId) : -1;
  const focusedIndex = focusedId ? items.findIndex((item) => item.id === focusedId) : -1;
  const selectedRow = selectedIndex >= 0 ? Math.floor(selectedIndex / perRow) : -1;
  const focusedRow = focusedIndex >= 0 ? Math.floor(focusedIndex / perRow) : -1;

  const frame = (controller: ViewSelectionController | null) => (
    <ViewScrollFrame
      className={className}
      onRefresh={onRefresh}
      infiniteScroll={infiniteScroll}
      loadingMoreLabel={labels.loadingMore}
      syncSlot={syncSlot}
      virtual={{
        count: rowCount,
        overscan: 2,
        estimateSize: 320,
        getKey: (row) => items[row * perRow]?.id ?? String(row),
        keep: [selectedRow, focusedRow],
        children: (row) => (
          <div className={cn('grid', GRID_COLUMN_CLASSES[columns], ROW_GAP[gap])}>
            {items.slice(row * perRow, row * perRow + perRow).map((item) => (
              <div
                key={item.id}
                data-selected={selectedItemId === item.id ? '' : undefined}
                data-slot="card-view-item"
                data-view-item={item.id}
                className="relative h-full min-w-0"
              >
                {renderItem(item, viewItemState(item.id, {
                  open: selectedItemId === item.id,
                  checked: selection?.selectedIds.includes(item.id) ?? false,
                  onOpen: onItemSelect ? () => onItemSelect(item) : undefined,
                  selection: controller,
                  onStep: (delta, source) => step(item.id, delta, source),
                }))}
              </div>
            ))}
          </div>
        ),
      }}
    />
  );

  if (!selection) return frame(null);
  return (
    <ViewSelectionScope selectedIds={selection.selectedIds} onSelectionChange={selection.onSelectionChange} order={itemIds}>
      {frame}
    </ViewSelectionScope>
  );
}
