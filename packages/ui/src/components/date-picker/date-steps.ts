import { addDays, differenceInCalendarDays, startOfDay } from 'date-fns';
import type { DateMatchers } from '@ui-sdk/react/calendar';
import { hasUnavailableDay, nextAvailableDate } from './date-availability';
import {
  clampDate,
  clampRange,
  isPeriodWithinBounds,
  isWithinBounds,
  shiftDateByGranularity,
  shiftRangeByGranularity,
  snapRangeToGranularity,
  type DateBounds,
  type DatePickerGranularity,
  type DateRange,
  type GranularityOptions,
} from './date-granularity';

export interface StepRules {
  /** The period one step moves by. */
  unit: DatePickerGranularity;
  granularity: DatePickerGranularity | undefined;
  periodOptions: GranularityOptions;
  bounds: DateBounds;
  unavailable: DateMatchers | undefined;
}

export function today(): Date {
  return startOfDay(new Date());
}

/** Same day count as `current`, starting at today. Empty → today alone. */
export function todayRange(current: DateRange | undefined): DateRange {
  const from = today();
  if (!current?.from) return { from, to: from };
  const spanDays = Math.max(0, differenceInCalendarDays(current.to ?? current.from, current.from));
  return { from, to: addDays(from, spanDays) };
}

/** The part of `range` that can be picked, or null when none of it can. */
export function pickableRange(range: DateRange, { bounds, unavailable }: Pick<StepRules, 'bounds' | 'unavailable'>): DateRange | null {
  const { from } = range;
  if (!from || !isWithinBounds(from, range.to ?? from, bounds)) return null;
  const clamped = clampRange(range, bounds);
  const start = clamped.from ?? from;
  return hasUnavailableDay(start, clamped.to ?? start, unavailable) ? null : clamped;
}

/** The range one step from `current`, or null when it can't be picked. Empty → today. */
export function stepRange(current: DateRange | undefined, step: number, rules: StepRules): DateRange | null {
  if (!current?.from) {
    const now = new Date();
    return pickableRange({ from: now, to: now }, rules);
  }
  const { unit, granularity, periodOptions } = rules;
  const shifted = shiftRangeByGranularity(current, unit, step, periodOptions);
  // Rebuild whole periods only when stepping by that period. A one-day shift of a week spans two weeks.
  if (unit !== granularity) return pickableRange(shifted, rules);
  return pickableRange(snapRangeToGranularity(shifted, granularity, periodOptions) ?? shifted, rules);
}

/** The date one step from `current`, past unavailable days, or null when there is none. Empty → today. */
export function stepDate(current: Date | undefined, step: number, rules: StepRules): Date | null {
  const { unit, granularity, periodOptions, bounds, unavailable } = rules;
  const shifted = current ? shiftDateByGranularity(current, unit, step) : new Date();
  const next = unavailable ? nextAvailableDate(shifted, step, unavailable, bounds) : shifted;
  if (!next) return null;
  return isPeriodWithinBounds(next, granularity ?? 'day', bounds, periodOptions) ? clampDate(next, bounds) : null;
}
