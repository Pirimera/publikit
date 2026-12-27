const DAY_MS = 24 * 60 * 60 * 1000;

function toDate(value: Date | string): Date {
  return typeof value === 'string' ? new Date(value) : value;
}

function localMidnight(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/** Calendar days from `date` to `now` in local time (0 = same day, 1 = the day before). */
function daysAgo(date: Date, now: Date): number {
  return Math.round((localMidnight(now) - localMidnight(date)) / DAY_MS);
}

function capitalize(text: string, locale: string): string {
  return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
}

/**
 * A day heading in the reader's language: "Today" / "Yesterday" (from `Intl.RelativeTimeFormat`,
 * so no strings to translate), the weekday within the last week, then the date (with the year
 * when it is not this year).
 */
export function formatActivityDay(value: Date | string, locale: string, now: Date = new Date()): string {
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return '';
  const ago = daysAgo(date, now);
  if (ago === 0 || ago === 1) {
    return capitalize(new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(-ago, 'day'), locale);
  }
  if (ago > 1 && ago < 7) {
    return capitalize(new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(date), locale);
  }
  const sameYear = date.getFullYear() === now.getFullYear();
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(date);
}

interface RowBase {
  /** Stable React key: the item id, or the first id of a run. */
  key: string;
  /** First row of its calendar day in display order: put `ActivityTimelineDay` in it. */
  dayStart: boolean;
  date: Date;
}

export type ActivityTimelineRow<T> =
  | (RowBase & { kind: 'item'; item: T })
  | (RowBase & { kind: 'run'; items: T[] });

export interface ActivityTimelineRowsOptions<T> {
  getId: (item: T) => string;
  getDate: (item: T) => Date | string;
  /** Items that may fold into a run with their neighbours (system events). */
  isEvent?: (item: T) => boolean;
  /** Consecutive events on one day fold into a single row from this many. Default 3. */
  minRun?: number;
  /** Keys of runs the reader opened; their events come back as single rows. */
  expanded?: ReadonlySet<string>;
}

/**
 * Turns timeline items, already in display order, into rows: runs of consecutive same-day events
 * fold into one (unless opened), and each row knows whether it starts a new day.
 */
export function buildActivityTimelineRows<T>(
  items: readonly T[],
  { getId, getDate, isEvent, minRun = 3, expanded }: ActivityTimelineRowsOptions<T>,
): ActivityTimelineRow<T>[] {
  const dayKey = (date: Date) => localMidnight(date);
  const rows: ActivityTimelineRow<T>[] = [];
  let previousDay: number | null = null;

  const push = (row: Omit<RowBase, 'dayStart'> & ({ kind: 'item'; item: T } | { kind: 'run'; items: T[] })) => {
    const day = dayKey(row.date);
    rows.push({ ...row, dayStart: day !== previousDay } as ActivityTimelineRow<T>);
    previousDay = day;
  };

  let run: Array<{ item: T; key: string; date: Date }> = [];
  const flush = () => {
    if (!run.length) return;
    // The original first event can move inside the run when another page arrives.
    if (run.length >= minRun && !run.some(({ key }) => expanded?.has(key))) {
      const { key, date } = run[0];
      push({ kind: 'run', key, date, items: run.map(({ item }) => item) });
    } else {
      for (const event of run) push({ kind: 'item', ...event });
    }
    run = [];
  };

  for (const item of items) {
    const key = getId(item);
    const date = toDate(getDate(item));
    if (isEvent?.(item)) {
      if (run.length && dayKey(run[0].date) !== dayKey(date)) flush();
      run.push({ key, item, date });
    } else {
      flush();
      push({ kind: 'item', key, item, date });
    }
  }
  flush();
  return rows;
}
