import { useCallback, useState, type ReactNode } from 'react';
import { Columns3 } from 'lucide-react';
import {
  Button,
  DataTable,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  EmptyState,
  LoadingState,
  type DataTableColumn,
  type DataTableSort,
} from '@publikit/ui';
import type { InfiniteScrollConfig, ViewSelectionProps } from './viewProps';
import { DEFAULT_TABLE_LABELS, type TableViewLabels } from './tableLabels';
import { canLoadPage } from './viewProps';
import { ViewScrollFrame } from './ViewScrollFrame';
import { GroupHeading } from './GroupHeading';
import { groupByKey } from '../../utils/group-items';
import type { TableSortState, ViewDensity } from './viewState';

export type { TableSortState } from './viewState';

export interface TableViewColumn<T extends { id: string } = { id: string }> {
  key: string;
  label: string;
  /** Cell body. Wins over `value`. */
  render?: (item: T) => ReactNode;
  /** Cell body when `render` is omitted. */
  value?: (item: T) => ReactNode;
  width?: string;
  sortable?: boolean;
  /** Value passed to onSortChange when this header is clicked. */
  sortField?: string;
  pin?: 'start' | 'end';
}

export interface TableViewProps<T extends { id: string } = { id: string }> {
  items: T[];
  columns: TableViewColumn<T>[];
  onItemSelect?: (item: T) => void;
  selectedItemId?: string | null;
  emptyMessage?: string;
  emptyIcon?: ReactNode;
  loading?: boolean;
  className?: string;
  /** Empty clears the sort. Shift-click adds a column. */
  sort?: readonly TableSortState[];
  onSortChange?: (sort: TableSortState[]) => void;
  /** All columns available for the visibility picker. Defaults to `columns`. */
  allColumns?: TableViewColumn<T>[];
  visibleColumnKeys?: string[];
  onVisibleColumnsChange?: (keys: string[]) => void;
  columnOrder?: readonly string[];
  onColumnOrderChange?: (keys: string[]) => void;
  columnWidths?: Readonly<Record<string, number>>;
  onColumnWidthsChange?: (widths: Record<string, number>) => void;
  density?: ViewDensity;
  onDensityChange?: (density: ViewDensity) => void;
  columnPickerLabel?: string;
  onRefresh?: () => Promise<void>;
  infiniteScroll?: InfiniteScrollConfig;
  syncSlot?: ReactNode;
  labels?: Partial<TableViewLabels>;
  selection?: ViewSelectionProps;
  groupBy?: (item: T) => string;
  groupLabel?: (id: string) => string;
  collapsedGroupIds?: readonly string[];
  onCollapsedGroupsChange?: (ids: string[]) => void;
}

function cell<T extends { id: string }>(column: TableViewColumn<T>, item: T): ReactNode {
  if (column.render) return column.render(item);
  if (column.value) return column.value(item);
  return null;
}

function px(width: string | undefined): number | undefined {
  const match = width ? /^(\d+(?:\.\d+)?)px$/.exec(width) : null;
  return match ? Number(match[1]) : undefined;
}

export function TableView<T extends { id: string }>({
  items,
  columns,
  onItemSelect,
  selectedItemId,
  emptyMessage,
  emptyIcon,
  loading = false,
  className,
  sort = [],
  onSortChange,
  allColumns,
  visibleColumnKeys,
  onVisibleColumnsChange,
  columnOrder,
  onColumnOrderChange,
  columnWidths,
  onColumnWidthsChange,
  density = 'regular',
  onDensityChange,
  columnPickerLabel,
  onRefresh,
  infiniteScroll,
  syncSlot,
  labels: labelsProp,
  selection,
  groupBy,
  groupLabel,
  collapsedGroupIds,
  onCollapsedGroupsChange,
}: TableViewProps<T>) {
  const labels = labelsProp ? { ...DEFAULT_TABLE_LABELS, ...labelsProp } : DEFAULT_TABLE_LABELS;
  const [viewport, setViewport] = useState<HTMLElement | null>(null);
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const closed = collapsedGroupIds ?? collapsed;
  const [localOrder, setLocalOrder] = useState<string[]>([]);
  const [localWidths, setLocalWidths] = useState<Record<string, number>>({});

  const changeOrder = (next: string[]) => {
    if (columnOrder === undefined) setLocalOrder(next);
    onColumnOrderChange?.(next);
  };
  const changeWidths = (next: Record<string, number>) => {
    if (columnWidths === undefined) setLocalWidths(next);
    onColumnWidthsChange?.(next);
  };

  const pickerColumns = allColumns ?? columns;
  // Stored preferences can outlive columns. Keep at least one pickable column.
  const visibleKeys = (visibleColumnKeys ?? columns.map((col) => col.key))
    .filter((key) => columns.some((col) => col.key === key));
  const pickable = pickerColumns.filter((col) => columns.some((entry) => entry.key === col.key));
  if (pickable.length && !pickable.some((col) => visibleKeys.includes(col.key))) {
    visibleKeys.push(pickable[0].key);
  }
  const visibleColumns = columns.filter((col) => visibleKeys.includes(col.key));
  const dataColumns: DataTableColumn<T>[] = visibleColumns.map((col) => ({
    id: col.key,
    header: col.label,
    cell: (item) => cell(col, item),
    width: px(col.width),
    sortable: col.sortable,
    pin: col.pin,
  }));
  const sortId = (field: string) => columns.find((col) => (col.sortField || col.key) === field)?.key ?? field;
  const sortField = (id: string) => {
    const column = columns.find((col) => col.key === id);
    return column?.sortField || column?.key || id;
  };
  const sorts: DataTableSort[] = sort.map((entry) => ({ id: sortId(entry.field), direction: entry.direction }));

  const toggleGroup = useCallback((id: string) => {
    const next = closed.includes(id) ? closed.filter((entry) => entry !== id) : [...closed, id];
    onCollapsedGroupsChange?.(next);
    if (!collapsedGroupIds) setCollapsed(next);
  }, [closed, collapsedGroupIds, onCollapsedGroupsChange]);

  if (loading) {
    return (
      <LoadingState
        variant="table"
        label={labels.loading}
        className={className}
        tableColumns={visibleColumns}
      />
    );
  }

  if (items.length === 0 && !canLoadPage(infiniteScroll)) {
    return <EmptyState message={emptyMessage ?? labels.noItems} icon={emptyIcon} className={className} />;
  }

  const groups = groupBy ? groupByKey(items, groupBy) : [{ id: '', items }];

  return (
    <ViewScrollFrame
      horizontal
      viewportClassName="px-6 pb-6"
      className={className}
      onRefresh={onRefresh}
      infiniteScroll={infiniteScroll}
      loadingMoreLabel={labels.loadingMore}
      syncSlot={syncSlot}
      onViewport={setViewport}
    >
      {onVisibleColumnsChange || onDensityChange ? (
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          {onDensityChange ? (
            <Button
              variant="outline"
              size="sm"
              aria-pressed={density === 'compact'}
              onClick={() => onDensityChange(density === 'compact' ? 'regular' : 'compact')}
            >
              {density === 'compact' ? labels.densityRegular : labels.densityCompact}
            </Button>
          ) : null}
          {onVisibleColumnsChange ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button variant="outline" size="sm">
                    <Columns3 className="h-4 w-4 me-2" aria-hidden />
                    {columnPickerLabel ?? labels.columns}
                  </Button>
                }
              />
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>{columnPickerLabel ?? labels.columns}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {pickerColumns.map((col) => {
                    const checked = visibleKeys.includes(col.key);
                    return (
                      <DropdownMenuCheckboxItem
                        key={col.key}
                        value={col.key}
                        checked={checked}
                        onCheckedChange={(next) => {
                          const enabled = next === true;
                          if (enabled) {
                            onVisibleColumnsChange(visibleKeys.includes(col.key) ? visibleKeys : [...visibleKeys, col.key]);
                            return;
                          }
                          if (!pickable.some((entry) => entry.key !== col.key && visibleKeys.includes(entry.key))) return;
                          onVisibleColumnsChange(visibleKeys.filter((key) => key !== col.key));
                        }}
                      >
                        {col.label}
                      </DropdownMenuCheckboxItem>
                    );
                  })}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>
      ) : null}

      <div className="mt-6 min-w-max rounded-lg border border-border bg-card">
        {groups.map((group) => {
          const hidden = !!groupBy && closed.includes(group.id);
          return (
            <section key={group.id}>
              {groupBy ? (
                <GroupHeading
                  label={groupLabel?.(group.id) ?? group.id}
                  count={group.items.length}
                  collapsed={hidden}
                  onToggle={() => toggleGroup(group.id)}
                  collapseLabel={labels.collapseGroup}
                  expandLabel={labels.expandGroup}
                />
              ) : null}
              {hidden ? null : (
                <DataTable
                  rows={group.items}
                  columns={dataColumns}
                  sort={sorts}
                  onSortChange={onSortChange && ((next) => onSortChange(next.map((entry) => ({ field: sortField(entry.id), direction: entry.direction }))))}
                  columnOrder={columnOrder ?? localOrder}
                  onColumnOrderChange={changeOrder}
                  columnWidths={columnWidths ?? localWidths}
                  onColumnWidthsChange={changeWidths}
                  density={density}
                  selectedId={selectedItemId}
                  onRowSelect={onItemSelect}
                  selectedIds={selection?.selectedIds}
                  onSelectionChange={selection?.onSelectionChange}
                  viewport={viewport}
                  labels={labels}
                />
              )}
            </section>
          );
        })}
      </div>
    </ViewScrollFrame>
  );
}
