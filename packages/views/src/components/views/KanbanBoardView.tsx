import { useId, useMemo, useState, useRef, useCallback, type ReactNode } from 'react';
import { Plus } from 'lucide-react';
import type { TransferLists, TransferMessage } from '@ui-sdk/core';
import { createParts } from '@ui-sdk/react/primitive';
import { Button, LoadingState, ScrollArea, VirtualList, type ItemControlProps } from '@publikit/ui';
import { cn } from '@publikit/utils';
import { itemControlIn } from './viewItemControl';
import type { ViewItemState, ViewSelectionProps } from './viewProps';
import { ViewSelectionScope } from './ViewSelection';
import { viewItemState } from './viewItemState';
import type { ViewSelectionController } from './view-selection-primitive';
import { kanbanBoard, type KanbanBoardMove } from './kanban-board-primitive';
import { DEFAULT_KANBAN_LABELS, type KanbanBoardLabels } from './kanbanLabels';

const parts = createParts(kanbanBoard, { root: 'div', column: 'div', item: 'div' });

/**
 * Generic interface for items that can be displayed in the kanban board
 */
export interface KanbanItem {
  id: string;
}

/**
 * Host-localised lane. `color` and `surfaceClassName` are Tailwind classes written
 * out in the host's source, so Tailwind emits them.
 */
export interface KanbanColumn {
  id: string;
  label: string;
  /** Header chip, e.g. `bg-blue-500/20 text-blue-600`. */
  color?: string;
  /** Tint behind the column's cards, e.g. `bg-blue-500/5`. Default `bg-muted/5`. */
  surfaceClassName?: string;
  /** Cards past this count are marked over the limit. Dropping still works. */
  limit?: number;
}

export interface KanbanBoardViewProps<T extends KanbanItem> {
  items: T[];
  loading?: boolean;
  /** Columns in display order. The board does not reorder them. */
  columns: KanbanColumn[];
  /**
   * The column an item sits in. An item whose column is not in `columns` is not
   * on the board: map items without one (no stage yet) to a column yourself.
   */
  getItemColumnId: (item: T) => string | undefined;
  /** Orders cards inside a column (numbers, then strings). Omitted: the order of `items`. */
  sortField?: keyof T;
  /**
   * Renders a card. Bind `state.onSelect` and spread `state.controlProps` on the
   * card's select button (a `StretchedButton`); the board only makes it draggable.
   */
  renderItem: (item: T, state: ViewItemState) => ReactNode;
  onItemSelect?: (item: T) => void;
  /**
   * Called when an item is moved / reordered.
   * `toIndex` is the destination index within the target column (including the
   * dragged item at its final position).
   */
  onItemMove?: (itemId: string, toColumnId: string, toIndex?: number, toLaneId?: string) => void;
  onColumnCreate?: (columnId: string) => void;
  selectedItemId?: string;
  defaultColumnColor?: string;
  emptyColumnMessage?: string;
  showCreateButton?: boolean;
  /** The name screen readers hear for a card while it is dragged. Default: the card's text. */
  getItemLabel?: (item: T) => string;
  /** Width class of a column. Default `w-64`. */
  columnWidth?: string;
  className?: string;
  renderColumnHeader?: (column: KanbanColumn, items: T[]) => ReactNode;
  labels?: Partial<KanbanBoardLabels>;
  /** Column ids that show only their header. */
  collapsedColumnIds?: readonly string[];
  onCollapsedColumnsChange?: (ids: string[]) => void;
  /** Items whose column is missing land here. Without it they stay off the board. */
  unassignedColumn?: KanbanColumn;
  /** Swimlane id. With `swimlanes`, each lane is a band of the same columns. */
  getSwimlane?: (item: T) => string;
  swimlanes?: { id: string; label: string }[];
  selection?: ViewSelectionProps;
}

type BoardState = TransferLists;

// Prefix the lane length so arbitrary host ids (including separators) round-trip.
function laneKey(lane: string, columnId: string): string {
  return `${lane.length}:${lane}${columnId}`;
}

function splitLaneKey(key: string): { lane: string; column: string } {
  const start = key.indexOf(':') + 1;
  const end = start + Number(key.slice(0, start - 1));
  return { lane: key.slice(start, end), column: key.slice(end) };
}

function columnKey(_lane: string, column: string) {
  return column;
}

function splitColumnKey(column: string) {
  return { lane: '', column };
}

function buildBoardState<T extends KanbanItem>(
  items: T[],
  keys: string[],
  resolveKey: (item: T) => string | undefined,
  sortField: keyof T | undefined,
): BoardState {
  const groups: Record<string, T[]> = Object.create(null);
  keys.forEach((key) => {
    groups[key] = [];
  });

  items.forEach((item) => {
    const key = resolveKey(item);
    if (key !== undefined && groups[key]) groups[key].push(item);
  });

  const board: BoardState = Object.create(null);
  Object.keys(groups).forEach((key) => {
    if (sortField !== undefined) {
      groups[key].sort((a, b) => {
        const aValue = a[sortField];
        const bValue = b[sortField];
        if (typeof aValue === 'number' && typeof bValue === 'number') return aValue - bValue;
        if (typeof aValue === 'string' && typeof bValue === 'string') {
          return aValue.localeCompare(bValue);
        }
        return 0;
      });
    }
    board[key] = groups[key].map((item) => item.id);
  });
  return board;
}

function reportMove(
  onItemMove: (itemId: string, toColumnId: string, toIndex?: number, toLaneId?: string) => void,
  itemId: string,
  toColumnId: string,
  toIndex: number,
  lane: string,
) {
  if (lane) onItemMove(itemId, toColumnId, toIndex, lane);
  else onItemMove(itemId, toColumnId, toIndex);
}

/** Logical keyboard move: column order follows reading direction, so arrows map per `dir`. */
export type KanbanMove = 'columnBefore' | 'columnAfter' | 'up' | 'down';

/** Map a Shift+Arrow key to a logical move; in RTL the board's columns run right-to-left. */
function kanbanMoveFromKey(key: string, rtl: boolean): KanbanMove | null {
  switch (key) {
    case 'ArrowLeft':
      return rtl ? 'columnAfter' : 'columnBefore';
    case 'ArrowRight':
      return rtl ? 'columnBefore' : 'columnAfter';
    case 'ArrowUp':
      return 'up';
    case 'ArrowDown':
      return 'down';
    default:
      return null;
  }
}
const MOVE_KEY_SHORTCUTS = 'Shift+ArrowLeft Shift+ArrowRight Shift+ArrowUp Shift+ArrowDown';

/** Where a bare arrow (or Home / End) takes focus: the card above / below, the neighbouring column, the column's ends. */
export type KanbanFocusMove = KanbanMove | 'first' | 'last';

function kanbanFocusFromKey(key: string, rtl: boolean): KanbanFocusMove | null {
  if (key === 'Home') return 'first';
  if (key === 'End') return 'last';
  return kanbanMoveFromKey(key, rtl);
}

interface BoardCardProps {
  id: string;
  boardId: string;
  focusRef?: (node: HTMLElement | null) => void;
  disabled: boolean;
  selected: boolean;
  /** Keyboard equivalent of dragging (Shift + arrows). Omitted when the board is read-only. */
  onMove?: (move: KanbanMove) => void;
  /** Bare arrows and Home / End move focus to another card. */
  onFocusMove: (move: KanbanFocusMove) => void;
  /** Renders the card with the extras its select button must carry. */
  children: (controlProps: ItemControlProps | undefined) => ReactNode;
}

/**
 * Drag surface only: a pointer drags it, and its copy follows the pointer. It
 * is not a control — the card's own select button (from `renderItem`) takes
 * focus, activation and the Shift+Arrow move through `state.controlProps`.
 */
function BoardCard({ id, boardId, focusRef, disabled, selected, onMove, onFocusMove, children }: BoardCardProps) {
  const controlProps: ItemControlProps = {
    'aria-keyshortcuts': onMove ? MOVE_KEY_SHORTCUTS : undefined,
    onKeyDown: (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const rtl = event.currentTarget.closest('[dir]')?.getAttribute('dir') === 'rtl';
      // Shift moves the card; a bare arrow only moves focus, so an unmodified
      // key never silently reorders someone's work.
      if (event.shiftKey) {
        const move = onMove ? kanbanMoveFromKey(event.key, rtl) : null;
        if (!move || !onMove) return;
        event.preventDefault();
        onMove(move);
        return;
      }
      const focusMove = kanbanFocusFromKey(event.key, rtl);
      if (event.key === 'j' || event.key === 'k') {
        event.preventDefault();
        onFocusMove(event.key === 'j' ? 'down' : 'up');
        return;
      }
      if (!focusMove) return;
      event.preventDefault();
      onFocusMove(focusMove);
    },
  };

  return (
    <parts.Item
      ref={focusRef}
      value={id}
      data-selected={selected ? '' : undefined}
      data-view-item={id}
      data-kanban-board={boardId}
      data-kanban-item={id}
      className={cn(
        'relative rounded-md data-[dragging]:opacity-40',
        'data-[drag-preview]:rotate-[1deg] data-[drag-preview]:cursor-grabbing data-[drag-preview]:shadow-lg',
        !disabled && 'touch-none cursor-grab active:cursor-grabbing',
      )}
    >
      {children(controlProps)}
    </parts.Item>
  );
}

/** Painted card surface: hugs its cards, so a near-empty column stays short. */
function columnSurfaceClassName(column: KanbanColumn) {
  return cn('rounded-lg p-1.5', column.surfaceClassName ?? 'bg-muted/5');
}

/**
 * Generic Kanban Board View — cards drag between columns on UI SDK `createTransfer`.
 */
export function KanbanBoardView<T extends KanbanItem>({
  items,
  loading,
  columns,
  getItemColumnId,
  sortField,
  renderItem,
  onItemSelect,
  onItemMove,
  onColumnCreate,
  selectedItemId,
  defaultColumnColor = 'bg-muted',
  emptyColumnMessage,
  showCreateButton = true,
  getItemLabel,
  columnWidth = 'w-64',
  className,
  renderColumnHeader,
  labels: labelsProp,
  collapsedColumnIds,
  onCollapsedColumnsChange,
  unassignedColumn,
  getSwimlane,
  swimlanes,
  selection,
}: KanbanBoardViewProps<T>) {
  const labels = labelsProp ? { ...DEFAULT_KANBAN_LABELS, ...labelsProp } : DEFAULT_KANBAN_LABELS;
  const boardId = useId();
  const [collapsedInternal, setCollapsedInternal] = useState<string[]>([]);
  const collapsed = collapsedColumnIds ?? collapsedInternal;
  // The target may be outside the virtual window or waiting for its new column.
  const [destination, setDestination] = useState<{ itemId: string; columnId?: string } | null>(null);
  const lastFocused = useRef<typeof destination>(null);
  const focusCard = useCallback((node: HTMLElement | null) => {
    if (!node || !destination || lastFocused.current === destination) return;
    lastFocused.current = destination;
    // A host can complete a move asynchronously. Respect focus changes in the meantime.
    const doc = node.ownerDocument;
    if (destination.columnId && doc.activeElement && doc.activeElement !== doc.body) return;
    const control = itemControlIn(node);
    control?.focus();
    control?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [destination]);

  const sortedColumns = useMemo(
    () => (unassignedColumn ? [unassignedColumn, ...columns] : columns),
    [columns, unassignedColumn],
  );
  const lanes = useMemo(() => {
    if (!getSwimlane) return [{ id: '', label: '' }];
    if (swimlanes && swimlanes.length > 0) return swimlanes;
    const ids: string[] = [];
    for (const item of items) {
      const id = getSwimlane(item);
      if (!ids.includes(id)) ids.push(id);
    }
    return ids.map((id) => ({ id, label: id }));
  }, [getSwimlane, items, swimlanes]);
  // Plain boards must expose the host's column ids to the SDK and its agent.
  // Only a board with swimlanes needs a compound list key.
  const listKey = getSwimlane ? laneKey : columnKey;
  const splitListKey = getSwimlane ? splitLaneKey : splitColumnKey;
  const listKeys = useMemo(
    () => lanes.flatMap((lane) => sortedColumns.map((column) => listKey(lane.id, column.id))),
    [lanes, sortedColumns, listKey],
  );
  const resolveKey = useCallback((item: T) => {
    const columnId = getItemColumnId(item);
    const known = sortedColumns.some((column) => column.id === columnId);
    const column = known ? columnId : unassignedColumn?.id;
    if (column === undefined) return undefined;
    return listKey(getSwimlane?.(item) ?? '', column);
  }, [getItemColumnId, getSwimlane, sortedColumns, unassignedColumn, listKey]);

  const itemsById = useMemo(() => {
    const map = new Map<string, T>();
    items.forEach((item) => map.set(item.id, item));
    return map;
  }, [items]);

  // The SDK draws the drag preview. Once dropped, the host owns the committed
  // order, including any optimistic update, rejection or workflow approval.
  const board = useMemo(
    () => buildBoardState(items, listKeys, resolveKey, sortField),
    [items, listKeys, resolveKey, sortField],
  );

  const getColumnName = (column: KanbanColumn): string => column.label;

  const getColumnColor = (column: KanbanColumn): string => column.color || defaultColumnColor;

  const canDrag = !!onItemMove;
  const visibleColumns = useMemo(
    () => sortedColumns.filter((column) => !collapsed.includes(column.id)),
    [sortedColumns, collapsed],
  );
  const columnIds = useMemo(
    () => listKeys.filter((key) => !collapsed.includes(splitListKey(key).column)),
    [listKeys, collapsed, splitListKey],
  );

  const handleDrop = ({ key, to, index }: KanbanBoardMove) => {
    const place = splitListKey(to);
    if (onItemMove) reportMove(onItemMove, key, place.column, index, place.lane);
  };
  const toggleCollapsed = (columnId: string) => {
    const next = collapsed.includes(columnId)
      ? collapsed.filter((id) => id !== columnId)
      : [...collapsed, columnId];
    onCollapsedColumnsChange?.(next);
    if (!collapsedColumnIds) setCollapsedInternal(next);
  };

  const itemLabel = (id: string) => {
    const item = itemsById.get(id);
    return item && getItemLabel ? getItemLabel(item) : undefined;
  };
  const columnLabel = (id: string) => {
    const place = splitListKey(id);
    return sortedColumns.find((column) => column.id === place.column)?.label;
  };
  const message = ({ type, label, list, position, total }: TransferMessage) => {
    switch (type) {
      case 'grab':
        return labels.cardGrabbed(label, list, position, total);
      case 'move':
        return labels.cardMoved(label, list, position, total);
      case 'drop':
        return labels.cardDropped(label, list, position, total);
      case 'cancel':
        return labels.cardCancelled(label);
      default: {
        const unhandled: never = type;
        return unhandled;
      }
    }
  };

  /** Focus the card `move` points at from `itemId`; a neighbouring column keeps the row, clamped, and skips empty columns. */
  const moveFocus = useCallback(
    (itemId: string, key: string, move: KanbanFocusMove) => {
      const laneKeys = columnIds.filter((candidate) => splitListKey(candidate).lane === splitListKey(key).lane);
      const columnIndex = laneKeys.indexOf(key);
      const ids = board[key] ?? [];
      const index = ids.indexOf(itemId);
      if (columnIndex < 0 || index < 0) return;
      let targetId: string | undefined;
      if (move === 'up') targetId = ids[index - 1];
      else if (move === 'down') targetId = ids[index + 1];
      else if (move === 'first') targetId = ids[0];
      else if (move === 'last') targetId = ids[ids.length - 1];
      else {
        const step = move === 'columnBefore' ? -1 : 1;
        for (let next = columnIndex + step; next >= 0 && next < laneKeys.length; next += step) {
          const nextIds = board[laneKeys[next]] ?? [];
          if (nextIds.length > 0) {
            targetId = nextIds[Math.min(index, nextIds.length - 1)];
            break;
          }
        }
      }
      if (!targetId || targetId === itemId) return;
      setDestination({ itemId: targetId });
    },
    [board, columnIds, splitListKey],
  );

  const moveItemKeyboard = useCallback(
    (item: T, fromColumn: KanbanColumn, lane: string, columnItemIds: string[], move: KanbanMove) => {
      if (!onItemMove) return;
      const fromIndex = columnItemIds.indexOf(item.id);
      if (fromIndex < 0) return;

      const columnIndex = visibleColumns.findIndex((column) => column.id === fromColumn.id);
      if (columnIndex < 0) return;

      if (move === 'columnBefore' || move === 'columnAfter') {
        const nextColumnIndex = move === 'columnBefore' ? columnIndex - 1 : columnIndex + 1;
        const nextColumn = visibleColumns[nextColumnIndex];
        if (!nextColumn) return;
        const nextKey = listKey(lane, nextColumn.id);
        const targetCount = board[nextKey]?.length ?? 0;
        setDestination({ itemId: item.id, columnId: nextKey });
        reportMove(onItemMove, item.id, nextColumn.id, Math.min(fromIndex, targetCount), lane);
        return;
      }

      if (move === 'up' || move === 'down') {
        const nextIndex = move === 'up' ? fromIndex - 1 : fromIndex + 1;
        if (nextIndex < 0 || nextIndex >= columnItemIds.length) return;
        reportMove(onItemMove, item.id, fromColumn.id, nextIndex, lane);
      }
    },
    [board, onItemMove, visibleColumns, listKey],
  );

  const selectionOrder = columnIds.flatMap((key) => board[key] ?? []);

  const surface = (controller: ViewSelectionController | null) => (
    <ScrollArea
      className={cn('h-full min-h-0', className)}
      orientation="horizontal"
      constrainContentWidth={false}
      contentClassName="h-full"
      viewportClassName="px-4 pt-2 pb-3"
    >
      <parts.Root
        value={board}
        onItemMove={handleDrop}
        order={columnIds}
        disabled={!canDrag}
        itemLabel={itemLabel}
        columnLabel={columnLabel}
        message={message}
        className={cn('flex h-full min-w-max gap-2', lanes.length > 1 ? 'flex-col' : 'items-stretch')}
      >
        {({ columns: shownBoard }) =>
          lanes.map((lane, laneIndex) => (
            <div key={lane.id} className="flex min-h-0 flex-1 items-stretch gap-2">
              {lane.label ? (
                <div className="sticky start-0 flex w-8 shrink-0 items-center justify-center bg-background text-xs font-medium text-muted-foreground [writing-mode:vertical-rl]">
                  {lane.label}
                </div>
              ) : null}
              {sortedColumns.map((column) => {
                const key = listKey(lane.id, column.id);
                const columnItemIds = shownBoard[key] ?? [];
                const columnItems = columnItemIds
                  .map((id) => itemsById.get(id))
                  .filter((item): item is T => !!item);
                const total = lanes.reduce((sum, entry) => sum + (shownBoard[listKey(entry.id, column.id)]?.length ?? 0), 0);
                const overLimit = column.limit !== undefined && total > column.limit;
                const isCollapsed = collapsed.includes(column.id);
                const columnColor = getColumnColor(column);
                const columnName = getColumnName(column);
                const cards = (index: number) => {
                  const itemId = columnItemIds[index];
                  const item = itemsById.get(itemId);
                  if (!item) return null;
                  return (
                    <BoardCard
                      id={item.id}
                      boardId={boardId}
                      focusRef={destination?.itemId === item.id && (!destination.columnId || destination.columnId === key)
                        ? focusCard : undefined}
                      disabled={!canDrag}
                      selected={selectedItemId === item.id}
                      onMove={
                        canDrag
                          ? (move) => {
                              moveItemKeyboard(item, column, lane.id, shownBoard[key] ?? [], move);
                            }
                          : undefined
                      }
                      onFocusMove={(move) => moveFocus(item.id, key, move)}
                    >
                      {(controlProps) =>
                        renderItem(item, viewItemState(item.id, {
                          open: selectedItemId === item.id,
                          checked: selection?.selectedIds.includes(item.id) ?? false,
                          onOpen: onItemSelect ? () => onItemSelect(item) : undefined,
                          selection: controller,
                          arrows: false,
                          onStep: (delta) => moveFocus(item.id, key, delta === 1 ? 'down' : 'up'),
                          extra: controlProps,
                        }))
                      }
                    </BoardCard>
                  );
                };

                return (
                  <div
                    key={key}
                    className={cn(isCollapsed ? 'w-10' : columnWidth, 'group flex h-full min-h-0 shrink-0 flex-col')}
                  >
                    {laneIndex === 0 ? (
                      renderColumnHeader && !isCollapsed ? (
                        renderColumnHeader(column, columnItems)
                      ) : (
                        <div className="mb-3 flex shrink-0 items-center justify-between px-1">
                          <div className="flex min-w-0 items-center gap-2">
                            <Button
                              variant="ghost"
                              size="compact"
                              type="button"
                              className={cn('min-h-6 min-w-6 truncate rounded px-2 py-0.5 text-xs font-medium', columnColor)}
                              aria-expanded={!isCollapsed}
                              aria-label={isCollapsed ? labels.expandColumn(columnName) : labels.collapseColumn(columnName)}
                              onClick={() => toggleCollapsed(column.id)}
                            >
                              {isCollapsed ? columnName.slice(0, 1) : columnName}
                            </Button>
                            <span className={cn('text-xs font-medium', overLimit ? 'text-destructive' : 'text-muted-foreground')}>
                              {column.limit !== undefined ? labels.overLimit(total, column.limit) : total}
                            </span>
                          </div>
                          {showCreateButton && onColumnCreate && !isCollapsed ? (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 opacity-100 motion-safe:transition-opacity pointer-fine:opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                              onClick={() => onColumnCreate(column.id)}
                              aria-label={labels.addToColumn(columnName)}
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                          ) : null}
                        </div>
                      )
                    ) : null}
                    <parts.Column
                      value={key}
                      className="flex min-h-0 flex-1 flex-col rounded-lg motion-safe:transition-colors data-[over]:ring-1 data-[over]:ring-primary/20"
                    >
                      {isCollapsed || columnItemIds.length === 0 ? (
                        <div className={cn('flex flex-col', !isCollapsed && columnSurfaceClassName(column))}>
                          {isCollapsed || columnItemIds.length > 0 ? null : (
                            <div className="flex items-center justify-center py-8 text-xs text-muted-foreground">
                              {emptyColumnMessage ?? labels.emptyColumn}
                            </div>
                          )}
                        </div>
                      ) : (
                        <VirtualList
                          count={columnItemIds.length}
                          estimateSize={88}
                          gapPx={8}
                          rowClassName="px-2"
                          keep={[destination?.itemId, selectedItemId].map(id => id == null ? -1 : columnItemIds.indexOf(id))}
                          getKey={(index) => columnItemIds[index]}
                          className={columnSurfaceClassName(column)}
                        >
                          {cards}
                        </VirtualList>
                      )}
                    </parts.Column>
                  </div>
                );
              })}
            </div>
          ))
        }
      </parts.Root>
    </ScrollArea>
  );

  if (loading) return <LoadingState variant="spinner" className={className} label={labels.loading} />;
  if (!selection) return surface(null);
  return (
    <ViewSelectionScope selectedIds={selection.selectedIds} onSelectionChange={selection.onSelectionChange} order={selectionOrder}>
      {surface}
    </ViewSelectionScope>
  );
}
