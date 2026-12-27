/** UTC weekday indices treated as non-working (0 = Sunday … 6 = Saturday). */
export const DEFAULT_NON_WORKING_DAYS = [0, 6] as const;

/** CSS repeating day grid; flips with `rtl` so columns stay aligned with the header. */
export function dayGridBackground(dayCount: number, rtl: boolean): string {
  const n = Math.max(1, dayCount);
  const direction = rtl ? 'to left' : 'to right';
  return `repeating-linear-gradient(${direction}, transparent 0, transparent calc(100% / ${n} - 1px), hsl(var(--border) / 0.28) calc(100% / ${n} - 1px), hsl(var(--border) / 0.28) calc(100% / ${n}))`;
}

/** Inclusive day index of `today` in `[windowStart, windowEnd)`, or -1 when out of range. */
export function todayDayIndex(today: Date, windowStart: Date, windowEnd: Date): number {
  const t = today.getTime();
  if (t < windowStart.getTime() || t >= windowEnd.getTime()) return -1;
  return Math.round((t - windowStart.getTime()) / (24 * 60 * 60 * 1000));
}

/** Inline-start percent for a day column's leading edge. */
export function dayStartPercent(index: number, dayCount: number): number {
  return (index / Math.max(1, dayCount)) * 100;
}

/** Width percent of one day column. */
export function dayWidthPercent(dayCount: number): number {
  return 100 / Math.max(1, dayCount);
}
