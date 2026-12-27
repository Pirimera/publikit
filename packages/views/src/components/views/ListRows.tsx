import { useMemo, useState, type ReactNode } from 'react';
import { EmptyState, LoadingState } from '@publikit/ui';
import { flattenGroups } from '../../utils/group-items';
import { GroupHeading } from './GroupHeading';
import { ViewScrollFrame } from './ViewScrollFrame';
import { ViewSelectionScope } from './ViewSelection';
import { useFocusedItem, viewItemState } from './viewItemState';
import { canLoadPage, type BaseViewProps, type ViewItemState } from './viewProps';
import type { ViewSelectionController } from './view-selection-primitive';
import type { ListViewLabels } from './listLabels';

export interface GroupedRows<T> {
  groupBy?: (item: T) => string;
  collapsedGroupIds?: readonly string[];
  onCollapsedGroupsChange?: (ids: string[]) => void;
}

interface ListRowsProps<T extends { id: string }> extends Omit<BaseViewProps<T>, 'renderItem'>, GroupedRows<T> {
  labels: ListViewLabels;
  groupLabel?: (id: string) => string;
  estimateSize?: number;
  underlay?: ReactNode;
  timeline?: boolean;
  pinSync?: boolean;
  children: (item: T, state: ViewItemState, toggle?: () => void) => ReactNode;
}

/** One visible order for grouping, keyboard navigation, ranges and measured rows. */
export function ListRows<T extends { id: string }>({
  items, labels, groupBy, groupLabel, collapsedGroupIds, onCollapsedGroupsChange,
  selection, selectedItemId, onItemSelect, loading, emptyMessage, emptyIcon,
  className, onRefresh, infiniteScroll, syncSlot, pinSync, timeline,
  estimateSize = 72, underlay, children,
}: ListRowsProps<T>) {
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const closed = collapsedGroupIds ?? collapsed;
  const { rows, order, positions } = useMemo(() => {
    const rows = flattenGroups(items, groupBy, closed);
    const positions = new Map<string, number>();
    rows.forEach((row, index) => {
      if (row.kind === 'item') positions.set(row.item.id, index);
    });
    return { rows, order: [...positions.keys()], positions };
  }, [items, groupBy, closed]);
  const { focusedId, step } = useFocusedItem(order);
  const checked = useMemo(() => new Set(selection?.selectedIds), [selection?.selectedIds]);

  function toggleGroup(id: string) {
    const next = closed.includes(id) ? closed.filter(entry => entry !== id) : [...closed, id];
    if (!collapsedGroupIds) setCollapsed(next);
    onCollapsedGroupsChange?.(next);
  }

  if (loading) {
    return <LoadingState variant={timeline ? 'timeline' : 'list'} label={labels.loading} className={className} />;
  }
  if (!items.length && !canLoadPage(infiniteScroll)) {
    return <EmptyState message={emptyMessage ?? labels.noItems} icon={emptyIcon} className={className} />;
  }

  const keep = [selectedItemId, focusedId].flatMap(id => id == null ? [] : positions.get(id) ?? []);
  const frame = (controller: ViewSelectionController | null) => (
    <ViewScrollFrame
      className={className}
      viewportClassName={pinSync ? '' : undefined}
      syncPlacement={pinSync ? 'pinned' : 'scroll'}
      syncSlot={syncSlot}
      onRefresh={onRefresh}
      infiniteScroll={infiniteScroll}
      loadingMoreLabel={labels.loadingMore}
      virtual={{
        count: rows.length,
        estimateSize: index => rows[index].kind === 'header' ? 36 : estimateSize,
        getKey: index => {
          const row = rows[index];
          return row.kind === 'header' ? `group:${row.id}` : `item:${row.item.id}`;
        },
        keep,
        underlay,
        children: index => {
          const row = rows[index];
          if (row.kind === 'header') {
            return (
              <GroupHeading
                label={groupLabel?.(row.id) ?? row.id}
                count={row.count}
                collapsed={closed.includes(row.id)}
                onToggle={() => toggleGroup(row.id)}
                collapseLabel={labels.collapseGroup}
                expandLabel={labels.expandGroup}
              />
            );
          }
          const { item } = row;
          return children(item, viewItemState(item.id, {
            open: selectedItemId === item.id,
            checked: checked.has(item.id),
            onOpen: onItemSelect ? () => onItemSelect(item) : undefined,
            selection: controller,
            onStep: (delta, source) => step(item.id, delta, source),
          }), controller ? () => controller.toggle(item.id) : undefined);
        },
      }}
    />
  );
  if (!selection) return frame(null);
  return (
    <ViewSelectionScope selectedIds={selection.selectedIds} onSelectionChange={selection.onSelectionChange} order={order}>
      {frame}
    </ViewSelectionScope>
  );
}
