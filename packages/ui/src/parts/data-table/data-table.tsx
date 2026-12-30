"use client";

import { useCallback, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import type { GridCell } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { cn } from "@publikit/utils";
import { useComponentLabels, useUiLabels } from "../../labels/ui-labels-context";
import { Checkbox } from "../checkbox";
import { ScrollArea } from "../scroll-area";
import { createDataTableController, dataTable } from "./data-table-primitive";
import { createVirtualWindow, emptyVirtualWindow } from "../virtual-window";

const parts = createParts(dataTable, { root: "div", row: "div", columnheader: "div", cell: "div" });

const RESIZE_STEP = 16;

export interface DataTableColumn<T> {
  id: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  width?: number;
  minWidth?: number;
  sortable?: boolean;
  pin?: "start" | "end";
}

export interface DataTableSort {
  id: string;
  direction: "asc" | "desc";
}

export interface DataTableLabels {
  table: string;
  selectAll: string;
  /** One row's checkbox, when `getRowLabel` gives no name. */
  selectRow: string;
}


export type DataTableDensity = "compact" | "regular";

export interface DataTableProps<T extends { id: string }> {
  rows: readonly T[];
  columns: readonly DataTableColumn<T>[];
  sort?: readonly DataTableSort[];
  onSortChange?: (sort: DataTableSort[]) => void;
  columnOrder?: readonly string[];
  onColumnOrderChange?: (ids: string[]) => void;
  columnWidths?: Readonly<Record<string, number>>;
  onColumnWidthsChange?: (widths: Record<string, number>) => void;
  density?: DataTableDensity;
  selectedId?: string | null;
  onRowSelect?: (row: T) => void;
  selectedIds?: readonly string[];
  onSelectionChange?: (ids: string[]) => void;
  /** The element that scrolls. Without it the table scrolls itself. */
  viewport?: HTMLElement | null;
  labels?: Partial<DataTableLabels>;
  className?: string;
  getRowLabel?: (row: T) => string;
}

function unusedId(id: string, ids: ReadonlyMap<string, unknown>): string {
  while (ids.has(id)) id += "_";
  return id;
}

function arrange<T>(order: readonly string[], columns: readonly DataTableColumn<T>[]): string[] {
  const pin = new Map(columns.map((column) => [column.id, column.pin]));
  const ids = [...new Set([...order.filter((id) => pin.has(id)), ...pin.keys()])];
  const start = ids.filter((id) => pin.get(id) === "start");
  const end = ids.filter((id) => pin.get(id) === "end");
  const middle = ids.filter((id) => pin.get(id) == null);
  return [...start, ...middle, ...end];
}

function widthOf<T>(column: DataTableColumn<T> | undefined, widths: Readonly<Record<string, number>>): number {
  if (!column) return 40;
  const stored = Object.prototype.hasOwnProperty.call(widths, column.id) ? widths[column.id] : undefined;
  return Math.max(column.minWidth ?? 0, stored ?? column.width ?? 160);
}

function isRtl(element: Element): boolean {
  return getComputedStyle(element).direction === "rtl";
}

function offsetWithin(element: HTMLElement, scroller: HTMLElement): number {
  return element.getBoundingClientRect().top - scroller.getBoundingClientRect().top - scroller.clientTop + scroller.scrollTop;
}

// A pointer click on a built-in control should leave the arrow keys with its cell.
function focusCellAfterClick(event: React.MouseEvent<HTMLElement>) {
  if (event.detail > 0) {
    event.currentTarget.closest<HTMLElement>('[role="gridcell"], [role="columnheader"]')?.focus({ preventScroll: true });
  }
}

function revealColumn(cell: HTMLElement, scroller: HTMLElement) {
  const row = cell.parentElement;
  if (!row || cell.style.position === "sticky" || scroller.scrollWidth <= scroller.clientWidth) return;
  const rtl = isRtl(cell);
  let left = scroller.getBoundingClientRect().left + scroller.clientLeft;
  let right = left + scroller.clientWidth;
  for (const sibling of row.children) {
    if (!(sibling instanceof HTMLElement) || sibling.style.position !== "sticky") continue;
    const rect = sibling.getBoundingClientRect();
    if (Boolean(sibling.style.insetInlineStart) !== rtl) left = Math.max(left, rect.right);
    else right = Math.min(right, rect.left);
  }
  const rect = cell.getBoundingClientRect();
  if (rect.left < left) scroller.scrollLeft += rect.left - left;
  else if (rect.right > right) scroller.scrollLeft += rect.right - right;
}

export function DataTable<T extends { id: string }>({
  rows,
  columns,
  sort = [],
  onSortChange,
  columnOrder,
  onColumnOrderChange,
  columnWidths,
  onColumnWidthsChange,
  density = "regular",
  selectedId,
  onRowSelect,
  selectedIds,
  onSelectionChange,
  viewport,
  labels: labelsProp,
  className,
  getRowLabel,
}: DataTableProps<T>) {
  const labels = useComponentLabels("dataTable", labelsProp);
  const { sortableGrabbed, sortableMoved, sortableDropped, sortableCancelled } = useUiLabels();
  const selectable = onSelectionChange !== undefined;
  const [controller] = useState(createDataTableController);
  const [ownViewport, setOwnViewport] = useState<HTMLElement | null>(null);
  const scroller = viewport ?? ownViewport;
  const [fallbackOrder, setFallbackOrder] = useState<string[]>(() => columns.map((column) => column.id));
  const [fallbackWidths, setFallbackWidths] = useState<Record<string, number>>({});
  const widths = columnWidths ?? fallbackWidths;
  const byId = useMemo(() => new Map(columns.map((column) => [column.id, column])), [columns]);
  const selectionColumn = selectable ? unusedId("__select", byId) : undefined;
  const order = useMemo(() => {
    const ids = arrange(columnOrder ?? fallbackOrder, columns);
    return selectionColumn ? [selectionColumn, ...ids] : ids;
  }, [columnOrder, fallbackOrder, columns, selectionColumn]);
  const rowIds = useMemo(() => rows.map(row => row.id), [rows]);
  const rowIndex = useMemo(() => new Map(rowIds.map((id, index) => [id, index])), [rowIds]);
  const selectedRow = selectedId == null ? undefined : rowIndex.get(selectedId);
  const rowHeight = density === "compact" ? 36 : 48;
  const boxRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const [scrollMargin, setScrollMargin] = useState(0);
  const activeRowRef = useRef<string | null>(null);

  const commitOrder = useCallback((next: string[]) => {
    const arranged = arrange(next, columns);
    onColumnOrderChange?.(arranged);
    if (!columnOrder) setFallbackOrder(arranged);
  }, [columnOrder, columns, onColumnOrderChange]);

  const commitWidth = useCallback((id: string, width: number) => {
    const next = { ...widths, [id]: width };
    onColumnWidthsChange?.(next);
    if (!columnWidths) setFallbackWidths(next);
  }, [columnWidths, onColumnWidthsChange, widths]);

  const gridColumns = order.map((id) => `${widthOf(byId.get(id), widths)}px`).join(" ");

  const windowState = {
    count: rows.length,
    estimate: () => rowHeight,
    key: (index: number) => rows[index]?.id ?? String(index),
    scrollMargin,
  };
  const [{ virtualizer, snapshot, subscribe, update }] = useState(() => createVirtualWindow(windowState, 8));
  useLayoutEffect(() => {
    update({
      count: rows.length,
      estimate: () => rowHeight,
      key: (index) => rows[index]?.id ?? String(index),
      keep: () => {
        const active = activeRowRef.current;
        const index = active == null ? undefined : rowIndex.get(active);
        const keep = selectedRow == null ? [] : [selectedRow];
        if (index != null && index !== selectedRow) keep.push(index);
        return keep;
      },
      scrollMargin,
    });
  }, [update, rows, rowHeight, scrollMargin, selectedRow, rowIndex]);
  useLayoutEffect(() => {
    if (!scroller) return undefined;
    return virtualizer.connect(scroller);
  }, [scroller, virtualizer]);
  const measureOffset = useCallback(() => {
    const box = boxRef.current;
    if (box && scroller) setScrollMargin(offsetWithin(box, scroller));
  }, [scroller]);
  // Equally tall groups can swap places without resizing their shared content.
  useLayoutEffect(measureOffset, [measureOffset, rows, density]);
  useLayoutEffect(() => {
    const box = boxRef.current;
    const header = headerRef.current;
    if (!box || !header || !scroller) return;
    const resize = new ResizeObserver(measureOffset);
    const observe = () => {
      resize.disconnect();
      resize.observe(header, { box: "border-box" });
      for (const child of scroller.children) {
        resize.observe(child, { box: "border-box" });
        if (child.contains(box)) break;
      }
    };
    observe();
    const children = new MutationObserver((records) => {
      if (records.some(record => record.target === scroller)) observe();
      measureOffset();
    });
    // Watch sibling insertions and moves along the path, without observing virtual row churn.
    for (let parent = box.parentElement?.parentElement; parent && scroller.contains(parent); parent = parent.parentElement) {
      children.observe(parent, { childList: true });
      if (parent === scroller) break;
    }
    return () => {
      children.disconnect();
      resize.disconnect();
    };
  }, [measureOffset, scroller]);
  const revealRow = useCallback((index: number) => {
    if (index < 0 || !scroller || typeof scroller.scrollTo !== "function") return;
    const headerHeight = headerRef.current?.offsetHeight ?? 0;
    const top = scrollMargin + index * rowHeight;
    if (top < scroller.scrollTop + headerHeight) scroller.scrollTo({ top: top - headerHeight });
    else if (top + rowHeight > scroller.scrollTop + scroller.clientHeight) {
      scroller.scrollTo({ top: top + rowHeight - scroller.clientHeight });
    }
  }, [rowHeight, scrollMargin, scroller]);
  const reveal = (cell: GridCell) => {
    const index = cell.row - 1;
    activeRowRef.current = rowIds[index] ?? null;
    revealRow(index);
  };
  const previousIndex = useRef(rowIndex);
  useLayoutEffect(() => {
    const before = previousIndex.current;
    previousIndex.current = rowIndex;
    const id = activeRowRef.current;
    const box = boxRef.current;
    if (id == null || !box?.contains(box.ownerDocument.activeElement)) return;
    const index = rowIndex.get(id);
    if (index != null && index !== before.get(id)) revealRow(index);
  }, [rowIndex, revealRow]);
  const { items, size } = useSyncExternalStore(subscribe, snapshot, emptyVirtualWindow);

  const toggleSort = (id: string, shift: boolean) => {
    if (!onSortChange) return;
    const existing = sort.find((entry) => entry.id === id);
    if (!shift) {
      onSortChange([{ id, direction: existing?.direction === "asc" ? "desc" : "asc" }]);
      return;
    }
    if (!existing) {
      onSortChange([...sort, { id, direction: "asc" }]);
      return;
    }
    onSortChange(sort.map((entry) => (entry.id === id ? { ...entry, direction: entry.direction === "asc" ? "desc" : "asc" } : entry)));
  };

  const isPinned = (id: string) => id === selectionColumn || byId.get(id)?.pin != null;

  const pinStyle = (id: string, index: number): CSSProperties | undefined => {
    const column = byId.get(id);
    if (!isPinned(id)) return undefined;
    if (id === selectionColumn || column?.pin === "start") {
      const before = order.slice(0, index).reduce((sum, key) => sum + widthOf(byId.get(key), widths), 0);
      return { position: "sticky", insetInlineStart: before, zIndex: 2 };
    }
    const after = order.slice(index + 1).reduce((sum, key) => sum + widthOf(byId.get(key), widths), 0);
    return { position: "sticky", insetInlineEnd: after, zIndex: 2 };
  };

  const selected = new Set(selectedIds);
  const allSelected = selectable && rows.length > 0 && rows.every((row) => selected.has(row.id));
  const someSelected = selectable && !allSelected && rows.some((row) => selected.has(row.id));

  const table = (
    <parts.Root
      // Rows hold only what is in view, so the full count is stated.
      aria-rowcount={rows.length + 1}
      className={cn("w-full min-w-max text-sm", className)}
      controller={controller}
      label={labels.table}
      selectedRow={selectedRow == null ? undefined : selectedRow + 1}
      rowIds={rowIds}
      columnCount={order.length}
      selectionColumn={selectionColumn}
      sortColumn={(id, shift) => {
        if (!onSortChange || !byId.get(id)?.sortable) return false;
        toggleSort(id, shift);
        return true;
      }}
      order={order}
      onOrderChange={(next) => commitOrder(next)}
      value={selectable ? [...selected] : undefined}
      onValueChange={selectable ? (next) => onSelectionChange?.([...next]) : undefined}
      onActivate={onRowSelect && ((index) => {
        const row = rows[index];
        if (row) onRowSelect(row);
      })}
      reveal={reveal}
      onFocusCapture={(event) => {
        const cell = event.target.closest<HTMLElement>('[role="gridcell"], [role="columnheader"]');
        if (!cell || cell.closest('[role="grid"]') !== event.currentTarget) return;
        activeRowRef.current = cell.closest<HTMLElement>('[data-view-item]')?.dataset.viewItem ?? null;
        if (scroller) revealColumn(cell, scroller);
      }}
      columnLabel={(id) => {
        const column = byId.get(id);
        return typeof column?.header === "string" ? column.header : id;
      }}
      reorderText={({ type, key, label, position, total }) => {
        const offset = selectable ? 1 : 0;
        if (type === "cancel") return sortableCancelled(label);
        const say = type === "grab" ? sortableGrabbed : type === "move" ? sortableMoved : sortableDropped;
        const next = order.filter(id => id !== key);
        next.splice(position - 1, 0, key);
        return say(label, arrange(next, columns).indexOf(key) + 1, total - offset);
      }}
    >
      <div ref={headerRef} className="sticky top-0 z-10 grid border-b border-border bg-card" style={{ gridTemplateColumns: gridColumns }} role="presentation">
        <parts.Row value={unusedId("header", rowIndex)} header current={false} aria-rowindex={1} className="contents">
          {order.map((id, index) => {
            const column = byId.get(id);
            const active = sort.find((entry) => entry.id === id);
            return (
              <parts.Columnheader
                key={id}
                value={id}
                col={index}
                className="relative flex h-11 items-center bg-card px-3 text-start text-xs font-medium text-muted-foreground"
                style={pinStyle(id, index)}
                aria-keyshortcuts={id === selectionColumn ? undefined : "Shift+ArrowLeft Shift+ArrowRight"}
                onKeyDown={(event) => {
                  if (id === selectionColumn || !event.shiftKey || event.target !== event.currentTarget) return;
                  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                  if (event.currentTarget.hasAttribute("data-dragging")) return;
                  event.preventDefault();
                  const wider = (event.key === "ArrowRight") !== isRtl(event.currentTarget);
                  commitWidth(id, Math.max(column?.minWidth ?? 80, widthOf(column, widths) + (wider ? RESIZE_STEP : -RESIZE_STEP)));
                }}
                aria-sort={column?.sortable ? (active ? (active.direction === "asc" ? "ascending" : "descending") : "none") : undefined}
              >
                {id === selectionColumn ? (
                  <Checkbox
                    tabIndex={-1}
                    checked={allSelected ? true : someSelected ? "indeterminate" : false}
                    aria-label={labels.selectAll}
                    onClick={(event) => {
                      event.stopPropagation();
                      focusCellAfterClick(event);
                    }}
                    onCheckedChange={() => controller.toggleAll()}
                  />
                ) : (
                  <>
                    {column?.sortable && onSortChange ? (
                      <button
                        type="button"
                        tabIndex={-1}
                        className="inline-flex items-center gap-1 hover:text-foreground"
                        onClick={(event) => {
                          focusCellAfterClick(event);
                          toggleSort(id, event.shiftKey);
                        }}
                      >
                        {column.header}
                        {active ? (active.direction === "asc" ? <ArrowUp className="h-3.5 w-3.5" aria-hidden /> : <ArrowDown className="h-3.5 w-3.5" aria-hidden />) : <ArrowUpDown className="h-3.5 w-3.5 opacity-40" aria-hidden />}
                      </button>
                    ) : (
                      column?.header
                    )}
                    <span
                      aria-hidden
                      className="absolute inset-y-0 end-0 w-1 cursor-col-resize touch-none before:absolute before:inset-y-0 before:-start-2 before:end-0"
                      onPointerDown={(event) => {
                        event.stopPropagation();
                        event.preventDefault();
                        const handle = event.currentTarget;
                        const startX = event.clientX;
                        const start = widthOf(column, widths);
                        const rtl = isRtl(handle);
                        const min = column?.minWidth ?? 80;
                        handle.setPointerCapture(event.pointerId);
                        const move = (pointer: PointerEvent) => {
                          const delta = pointer.clientX - startX;
                          commitWidth(id, Math.max(min, Math.round(start + (rtl ? -delta : delta))));
                        };
                        const stop = () => {
                          handle.removeEventListener("pointermove", move);
                          handle.removeEventListener("pointerup", stop);
                          handle.removeEventListener("pointercancel", stop);
                        };
                        handle.addEventListener("pointermove", move);
                        handle.addEventListener("pointerup", stop);
                        handle.addEventListener("pointercancel", stop);
                      }}
                    />
                  </>
                )}
              </parts.Columnheader>
            );
          })}
        </parts.Row>
      </div>
      <div ref={boxRef} className="relative w-full" style={{ height: `${size}px` }}>
        {items.map((item) => {
          // During a sort the virtual window still describes the previous order until layout.
          const index = rowIndex.get(item.key);
          if (index == null) return null;
          const row = rows[index];
          return (
            <div
              key={row.id}
              data-index={index}
              className="absolute inset-x-0 top-0"
              style={{ transform: `translateY(${index * rowHeight}px)` }}
            >
              <parts.Row
                value={row.id}
                current={selectedId === row.id}
                aria-rowindex={index + 2}
                className={cn(
                  "group/row grid border-b border-border",
                  onRowSelect && "cursor-pointer hover:bg-muted/50",
                  selectedId === row.id && "bg-primary/10",
                )}
                style={{ gridTemplateColumns: gridColumns, height: rowHeight }}
                data-view-item={row.id}
              >
                {order.map((id, col) => (
                  <parts.Cell
                    key={`${row.id}:${id}`}
                    value={`${row.id}:${id}`}
                    row={index + 1}
                    col={col}
                    className={cn(
                      "flex items-center truncate px-3",
                      // A pinned cell covers what scrolls under it, so it paints the row's look over an opaque base.
                      isPinned(id) && "bg-card before:pointer-events-none before:absolute before:inset-0 before:-z-10",
                      isPinned(id) && onRowSelect && "group-hover/row:before:bg-muted/50",
                      isPinned(id) && selectedId === row.id && "before:bg-primary/10",
                    )}
                    style={pinStyle(id, col)}
                  >
                    {id === selectionColumn ? (
                      <Checkbox
                        tabIndex={-1}
                        checked={selected.has(row.id)}
                        aria-label={getRowLabel?.(row) ?? labels.selectRow}
                        onClick={(event) => {
                          event.stopPropagation();
                          focusCellAfterClick(event);
                        }}
                        onCheckedChange={() => controller.toggle(row.id)}
                      />
                    ) : (
                      byId.get(id)?.cell(row)
                    )}
                  </parts.Cell>
                ))}
              </parts.Row>
            </div>
          );
        })}
      </div>
    </parts.Root>
  );

  if (viewport) return table;
  return (
    // No edge fade: it would dim the sticky header.
    <ScrollArea orientation="both" fade={false} viewportRef={setOwnViewport} className="h-full min-h-0" viewportClassName="h-full">
      {table}
    </ScrollArea>
  );
}
