import { type ReactNode } from 'react';
import { Activity } from 'lucide-react';
import { cn } from '@publikit/utils';
import { LiveTimestamp } from '@publikit/ui';
import type { BaseViewProps, ViewItemState } from './viewProps';
import { DEFAULT_ACTIVITY_LABELS, type ActivityViewLabels } from './activityLabels';
import { ListRows } from './ListRows';
import { DEFAULT_LIST_LABELS } from './listLabels';

export interface ActivityViewProps<T extends { id: string }> extends BaseViewProps<T> {
  showTimestamp?: boolean;
  timeline?: boolean;
  /** Marker column. When omitted, the timeline draws a dot and the card list draws nothing. */
  renderMarker?: (item: T) => ReactNode;
  /** When the item happened. Without it the row has no timestamp. */
  getDate?: (item: T) => Date | null;
  labels?: Partial<ActivityViewLabels>;
  formatRelative?: (date: Date) => string;
  formatAbsolute?: (date: Date) => string;
}

function ActivityRow<T extends { id: string }>({
  item,
  timeline,
  state,
  showTimestamp,
  date,
  renderItem,
  renderMarker,
  formatRelative,
  formatAbsolute,
}: {
  item: T;
  timeline: boolean;
  state: ViewItemState;
  showTimestamp: boolean;
  date: Date | null;
  renderItem: (item: T, state: ViewItemState) => ReactNode;
  renderMarker?: (item: T) => ReactNode;
  formatRelative?: (date: Date) => string;
  formatAbsolute?: (date: Date) => string;
}) {
  const marker = renderMarker?.(item);
  const showMarker = Boolean(marker) || timeline;

  // The item draws its own surface and selected look; the row only adds the marker column and the timestamp.
  return (
    <div
      data-selected={state.selected ? '' : undefined}
      data-slot="activity-view-item"
      data-view-item={item.id}
      className="relative flex gap-3"
    >
      {showMarker ? (
        <div
          className={cn('relative z-10 shrink-0', timeline && 'flex w-10 justify-center')}
          data-slot="activity-marker"
        >
          {marker ?? (
            <div
              className="mt-1.5 h-3 w-3 rounded-full border-2 border-background bg-primary"
              data-slot="activity-dot"
              aria-hidden="true"
            />
          )}
        </div>
      ) : null}
      <div className={cn('min-w-0 flex-1', timeline ? 'pb-6' : 'pb-4')}>
        {renderItem(item, state)}
        {showTimestamp && date && Number.isFinite(date.getTime()) ? (
          <LiveTimestamp
            date={date}
            showIcon
            className="mt-2 shrink-0 text-xs text-muted-foreground"
            formatRelative={formatRelative}
            formatAbsolute={formatAbsolute}
          />
        ) : null}
      </div>
    </div>
  );
}

export function ActivityView<T extends { id: string }>({
  renderItem, showTimestamp = true, timeline = true, renderMarker, getDate, emptyIcon,
  labels: labelsProp, formatRelative, formatAbsolute, ...list
}: ActivityViewProps<T>) {
  const labels = { ...DEFAULT_ACTIVITY_LABELS, ...labelsProp };
  return (
    <ListRows
      {...list}
      timeline={timeline}
      labels={{ ...DEFAULT_LIST_LABELS, ...labels, noItems: labels.noActivity }}
      emptyIcon={emptyIcon ?? <Activity className="size-12 text-muted-foreground" />}
      estimateSize={timeline ? 96 : 72}
      underlay={timeline ? (
        <div className="absolute bottom-0 start-5 top-0 w-0.5 -translate-x-1/2 bg-border rtl:translate-x-1/2" />
      ) : undefined}
    >
      {(item, state) => (
        <ActivityRow
          item={item}
          timeline={timeline}
          state={state}
          showTimestamp={showTimestamp}
          date={getDate?.(item) ?? null}
          renderItem={renderItem}
          renderMarker={renderMarker}
          formatRelative={formatRelative}
          formatAbsolute={formatAbsolute}
        />
      )}
    </ListRows>
  );
}
