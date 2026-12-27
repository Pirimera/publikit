import { createContext, useContext, type ReactNode } from 'react';
import { TimelineConnector, TimelineItem, TimelineTime, TimelineTitle } from '@ui-sdk/react/timeline';
import { cn } from '@publikit/utils';

/** True only for the direct row content of an entry; nested content (reply quotes) resets it. */
const ActivityEntryScope = createContext(false);

export interface ActivityTimelineEntryProps {
  className?: string;
  children: ReactNode;
}

/**
 * One event in an `ActivityTimeline`: a roving-focus list item named by its row's title and
 * described by its time. The rail runs from under the avatar or marker to the next entry and
 * stops after the last one. Entries added after the list first renders fade in.
 */
export function ActivityTimelineEntry({ className, children }: ActivityTimelineEntryProps) {
  return (
    <TimelineItem
      className={cn(
        'group/entry relative rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        'group-data-[ready]/activity-list:transition-[opacity,translate] group-data-[ready]/activity-list:duration-300 group-data-[ready]/activity-list:ease-out group-data-[ready]/activity-list:starting:translate-y-1 group-data-[ready]/activity-list:starting:opacity-0 motion-reduce:transition-none',
        className,
      )}
    >
      {/* top-16 = the day heading (h-5 + mb-4) above the 28px avatar column. */}
      <TimelineConnector className="absolute start-3.5 top-7 -bottom-(--activity-gap) w-px -translate-x-1/2 bg-border group-has-[>[data-activity-day]]/entry:top-16 rtl:translate-x-1/2 group-data-[last]/entry:hidden" />
      <ActivityEntryScope.Provider value>{children}</ActivityEntryScope.Provider>
    </TimelineItem>
  );
}

/**
 * A day heading ("Today", "Monday", "3 March") inside the first entry of that day, before its
 * row. It stays out of the entry's name, which comes from the row title.
 */
export function ActivityTimelineDay({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      data-activity-day=""
      className={cn(
        'mb-4 flex h-5 items-center gap-3 text-xs font-medium text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function ActivityEntryNested({ children }: { children: ReactNode }) {
  return <ActivityEntryScope.Provider value={false}>{children}</ActivityEntryScope.Provider>;
}

export function ActivityEntryTitle({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const inEntry = useContext(ActivityEntryScope);
  return inEntry ? (
    <TimelineTitle className={className}>{children}</TimelineTitle>
  ) : (
    <div className={className}>{children}</div>
  );
}

export function ActivityEntryTime({
  dateTime,
  className,
  children,
}: {
  dateTime?: string;
  className?: string;
  children: ReactNode;
}) {
  const inEntry = useContext(ActivityEntryScope);
  return inEntry ? (
    <TimelineTime dateTime={dateTime} className={className}>
      {children}
    </TimelineTime>
  ) : (
    <time dateTime={dateTime} className={className}>
      {children}
    </time>
  );
}
