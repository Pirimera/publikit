import { useEffect, useRef, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@publikit/utils';
import { Button, Calendar, EmptyState, LoadingState, ScrollArea, fromISODate, toISODate, type ISODate } from '@publikit/ui';
import { canLoadPage, type BaseViewProps, type InfiniteScrollConfig } from './viewProps';
import { ViewScrollFrame } from './ViewScrollFrame';
import { DEFAULT_CALENDAR_LABELS, type CalendarViewLabels } from './calendarLabels';
import { ViewSelectionScope } from './ViewSelection';
import { useFocusedItem, viewItemState } from './viewItemState';
import type { ViewSelectionController } from './view-selection-primitive';

export type CalendarLayout = 'agenda' | 'month' | 'week';

export interface CalendarViewProps<T extends { id: string }> extends Omit<BaseViewProps<T>, 'syncSlot' | 'onRefresh' | 'infiniteScroll'> {
  /** The day the item belongs to. Without it, no day is marked. */
  getDate?: (item: T) => Date | null;
  /** Moves an item to another day. Enables dragging a chip onto a day, and Shift with Left or Right. */
  onItemDateChange?: (item: T, date: Date) => void;
  layout?: CalendarLayout;
  /** Pages the chronological list. Month and week grids use the supplied date range. */
  agendaPagination?: InfiniteScrollConfig;
  itemsHeading?: string;
  clearDayLabel?: string;
  labels?: Partial<CalendarViewLabels>;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function startOfWeek(date: Date): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() - next.getDay());
  return next;
}

function changeMonth(date: Date, delta: number): Date {
  const next = new Date(date);
  next.setDate(1);
  next.setMonth(next.getMonth() + delta);
  return next;
}

export function CalendarView<T extends { id: string }>({
  items,
  renderItem,
  onItemSelect,
  selectedItemId,
  emptyMessage,
  emptyIcon,
  loading = false,
  className,
  getDate,
  itemsHeading,
  clearDayLabel,
  labels: labelsProp,
  layout = 'agenda',
  agendaPagination,
  onItemDateChange,
  selection,
}: CalendarViewProps<T>) {
  const labels = labelsProp ? { ...DEFAULT_CALENDAR_LABELS, ...labelsProp } : DEFAULT_CALENDAR_LABELS;
  const [selectedDay, setSelectedDay] = useState<ISODate | null>(null);
  const [anchor, setAnchor] = useState(() => new Date());
  const drag = useRef<{ id: string; pointerId: number } | null>(null);
  useEffect(() => {
    if (!onItemDateChange || layout === 'agenda') return;
    const clear = () => { drag.current = null; };
    const end = (event: PointerEvent) => {
      if (event.pointerId === drag.current?.pointerId) clear();
    };
    document.addEventListener('pointerup', end);
    document.addEventListener('pointercancel', end, true);
    window.addEventListener('blur', clear);
    return () => {
      clear();
      document.removeEventListener('pointerup', end);
      document.removeEventListener('pointercancel', end, true);
      window.removeEventListener('blur', clear);
    };
  }, [layout, onItemDateChange]);
  const resolveDate = getDate ?? (() => null);

  const itemsByDate = items.reduce((acc, item) => {
    const date = resolveDate(item);
    if (date && Number.isFinite(date.getTime())) {
      const dateKey = toISODate(date);
      if (!acc[dateKey]) acc[dateKey] = [];
      acc[dateKey].push(item);
    }
    return acc;
  }, {} as Record<ISODate, T[]>);

  // ISO dates sort as strings: the days read in calendar order.
  const dayEntries = Object.entries(itemsByDate).sort(([a], [b]) => a.localeCompare(b));
  const visibleEntries = selectedDay ? dayEntries.filter(([key]) => key === selectedDay) : dayEntries;

  const origin = layout === 'week' ? startOfWeek(anchor) : startOfWeek(new Date(anchor.getFullYear(), anchor.getMonth(), 1));
  const count = layout === 'agenda' ? 0 : layout === 'week' ? 7 : 42;
  const days = Array.from({ length: count }, (_, index) => addDays(origin, index));
  const ordered = layout === 'agenda'
    ? visibleEntries.flatMap(([, entries]) => entries)
    : days.flatMap((day) => itemsByDate[toISODate(day)] ?? []);
  const itemIds = ordered.map((item) => item.id);
  const { step } = useFocusedItem(itemIds);

  if (loading) {
    return <LoadingState variant="spinner" className={className} label={labels.loading} />;
  }

  const paging = layout === 'agenda' && canLoadPage(agendaPagination);
  if (items.length === 0 && !paging) {
    return (
      <EmptyState
        message={emptyMessage ?? labels.noItems}
        icon={emptyIcon || <CalendarIcon className="h-12 w-12 text-muted-foreground" />}
        className={className}
      />
    );
  }

  const itemNode = (item: T, controller: ViewSelectionController | null) => (
    <div
      key={item.id}
      data-view-item={item.id}
      data-slot="calendar-view-item"
      data-selected={selectedItemId === item.id ? '' : undefined}
      className="relative min-w-0"
      onPointerDown={onItemDateChange && layout !== 'agenda' ? (event) => {
        if (event.button !== 0 || event.isPrimary === false) return;
        drag.current = { id: item.id, pointerId: event.pointerId };
        const target = event.target;
        if (target instanceof Element && target.hasPointerCapture?.(event.pointerId)) {
          target.releasePointerCapture(event.pointerId);
        }
      } : undefined}
    >
      {renderItem(item, viewItemState(item.id, {
        open: selectedItemId === item.id,
        checked: selection?.selectedIds.includes(item.id) ?? false,
        onOpen: onItemSelect ? () => onItemSelect(item) : undefined,
        selection: controller,
        onStep: (delta, source) => step(item.id, delta, source),
        extra: onItemDateChange ? {
          onKeyDown: (event) => {
            if (!event.shiftKey || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
            const current = resolveDate(item);
            if (!current || !Number.isFinite(current.getTime())) return;
            event.preventDefault();
            const rtl = event.currentTarget.matches(':dir(rtl)');
            const forward = event.key === 'ArrowRight' ? !rtl : rtl;
            onItemDateChange(item, addDays(current, forward ? 1 : -1));
          },
        } : undefined,
      }))}
    </div>
  );

  const withSelection = (node: (controller: ViewSelectionController | null) => React.ReactNode) => (
    selection ? (
      <ViewSelectionScope selectedIds={selection.selectedIds} onSelectionChange={selection.onSelectionChange} order={itemIds}>
        {node}
      </ViewSelectionScope>
    ) : node(null)
  );

  if (layout === 'month' || layout === 'week') {
    const drop = (day: Date, pointerId: number) => {
      const active = drag.current;
      if (!active || active.pointerId !== pointerId || !onItemDateChange) return;
      drag.current = null;
      const item = ordered.find((entry) => entry.id === active.id);
      if (!item) return;
      const current = resolveDate(item);
      if (!current || !Number.isFinite(current.getTime()) || toISODate(current) === toISODate(day)) return;
      const next = new Date(current);
      next.setFullYear(day.getFullYear(), day.getMonth(), day.getDate());
      onItemDateChange(item, next);
    };
    return withSelection((controller) => (
      <div className={cn('flex h-full min-h-0 flex-col p-4', className)}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">{layout === 'week' ? labels.day(origin) : labels.month(anchor)}</h2>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" onClick={() => setAnchor(new Date())}>{labels.today}</Button>
            <Button variant="ghost" size="icon" aria-label={labels.previous} onClick={() => setAnchor((date) => layout === 'week' ? addDays(date, -7) : changeMonth(date, -1))}>
              <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />
            </Button>
            <Button variant="ghost" size="icon" aria-label={labels.next} onClick={() => setAnchor((date) => layout === 'week' ? addDays(date, 7) : changeMonth(date, 1))}>
              <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
            </Button>
          </div>
        </div>
        <ScrollArea orientation="both" fade={false} constrainContentWidth={false} className="min-h-0 flex-1">
          <div className="grid min-w-[42rem] grid-cols-7 gap-px rounded-lg border border-border bg-border">
            {days.slice(0, 7).map((day) => (
              <div key={toISODate(day)} className="bg-card px-2 py-1 text-xs text-muted-foreground">{labels.weekday(day)}</div>
            ))}
            {days.map((day) => {
              const iso = toISODate(day);
              const outside = layout === 'month' && day.getMonth() !== anchor.getMonth();
              return (
                <div
                  key={iso}
                  data-cal-day={iso}
                  className={cn('min-h-24 bg-card p-1', outside && 'bg-muted/30 text-muted-foreground')}
                  onPointerUp={(event) => drop(day, event.pointerId)}
                >
                  <div className="px-1 text-xs">{day.getDate()}</div>
                  <div className="space-y-1">
                    {(itemsByDate[iso] ?? []).map((item) => itemNode(item, controller))}
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollArea>
      </div>
    ));
  }

  return withSelection((controller) => (
    <ViewScrollFrame className={className} infiniteScroll={agendaPagination} loadingMoreLabel={labels.loadingMore}>
      <div className="flex flex-col gap-6 lg:flex-row">
        <div className="flex-shrink-0">
          <Calendar
            className="rounded-lg border border-border bg-card p-3"
            mode="single"
            value={selectedDay}
            onValueChange={(value) => setSelectedDay(typeof value === 'string' ? value : null)}
            deselectable
            dayClassName={(day) =>
              itemsByDate[day.date] ? 'bg-primary/15 text-primary font-semibold' : undefined
            }
          />
        </div>

        <div className="min-w-0 flex-1 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-lg font-semibold">{itemsHeading ?? labels.items}</h3>
            {selectedDay ? (
              <Button
                variant="ghost"
                size="sm"
                type="button"
                className="text-sm text-muted-foreground hover:text-foreground"
                onClick={() => setSelectedDay(null)}
              >
                {clearDayLabel ?? labels.showAll}
              </Button>
            ) : null}
          </div>
          <div className="space-y-2">
            {visibleEntries.length === 0 && !paging ? (
              <p className="text-sm text-muted-foreground">{emptyMessage ?? labels.noItems}</p>
            ) : (
              visibleEntries.map(([date, dateItems]) => (
                <div key={date} className="space-y-2">
                  <div className="text-sm font-medium text-muted-foreground">
                    {labels.day(fromISODate(date))}
                  </div>
                  {dateItems.map((item) => itemNode(item, controller))}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </ViewScrollFrame>
  ));
}
