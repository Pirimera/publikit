import { addDays } from 'date-fns';
import type { DateMatcher, DateMatchers } from '@ui-sdk/react/calendar';
import { isWithinBounds, type DateBounds } from './date-granularity';
import { toISODate } from './iso-date';

const MAX_SKIPPED_DAYS = 366;

function matches(date: Date, matcher: DateMatcher): boolean {
  const iso = toISODate(date);
  if (typeof matcher === 'string') return iso === matcher;
  if (typeof matcher === 'function') return matcher(iso);
  if ('from' in matcher) return iso >= matcher.from && iso <= matcher.to;
  if ('weekday' in matcher) return matcher.weekday.includes(date.getDay());
  if ('before' in matcher) return iso < matcher.before;
  return iso > matcher.after;
}

/** Whether `unavailable` names this day, read as the calendar reads it. */
export function isUnavailable(date: Date, unavailable: DateMatchers | undefined): boolean {
  if (!unavailable) return false;
  const list = Array.isArray(unavailable) ? (unavailable as readonly DateMatcher[]) : [unavailable as DateMatcher];
  return list.some((matcher) => matches(date, matcher));
}

/** Whether any day from `from` to `to` is unavailable. */
export function hasUnavailableDay(from: Date, to: Date, unavailable: DateMatchers | undefined): boolean {
  if (!unavailable) return false;
  for (let day = from; toISODate(day) <= toISODate(to); day = addDays(day, 1)) {
    if (isUnavailable(day, unavailable)) return true;
  }
  return false;
}

/** `date`, or the nearest day after it (before it when `step` is negative) that can be picked. */
export function nextAvailableDate(
  date: Date,
  step: number,
  unavailable: DateMatchers | undefined,
  bounds: DateBounds,
): Date | null {
  let day = date;
  for (let skipped = 0; skipped <= MAX_SKIPPED_DAYS && isWithinBounds(day, day, bounds); skipped += 1) {
    if (!isUnavailable(day, unavailable)) return day;
    day = addDays(day, step < 0 ? -1 : 1);
  }
  return null;
}