import type { TimelineFormatters } from './types';

/** Reuse one set per locale. The grid's UTC days must stay on the same Gregorian date in every zone. */
export function createTimelineFormatters(locale?: string): TimelineFormatters {
  const options = { timeZone: 'UTC', calendar: 'gregory' };
  const day = new Intl.DateTimeFormat(locale, { ...options, day: 'numeric' });
  const month = new Intl.DateTimeFormat(locale, { ...options, month: 'short' });
  const date = new Intl.DateTimeFormat(locale, { ...options, dateStyle: 'medium' });
  return {
    formatDay: day.format,
    formatMonth: month.format,
    formatRange: (start, end) => `${date.format(start)} – ${date.format(end)}`,
  };
}
