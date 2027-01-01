import { format, isSameDay, set, type Locale } from 'date-fns';
import type { DatePickerValue } from '@ui-sdk/react/date-picker';
import {
  formatDateByGranularity,
  formatRangeByGranularity,
  type DatePickerGranularity,
  type DateRange,
  type GranularityOptions,
} from './date-granularity';
import type { DatePickerLabels, DatePickerProps, DatePickerYearRange } from './date-picker-types';
import { toISODate } from './iso-date';

const DEFAULT_YEAR_SPAN = 10;

/** The value as the UI SDK picker holds it. */
export function toPickerValue(props: DatePickerProps): DatePickerValue {
  // Its own calendar holds the days: the picker around it only knows whether there are any.
  if (props.mode === 'multiple') return props.value?.[0] ? toISODate(props.value[0]) : null;
  if (props.mode === 'range') {
    const from = props.value?.from;
    if (!from) return null;
    return [toISODate(from), toISODate(props.value?.to ?? from)];
  }
  return props.value ? toISODate(props.value) : null;
}

/** Whether single days are picked, not whole periods. */
export function hasDays(granularity: DatePickerGranularity | undefined): boolean {
  return !granularity || granularity === 'day';
}

export function withTimeOf(date: Date, time: Date): Date {
  return set(date, { hours: time.getHours(), minutes: time.getMinutes(), seconds: 0, milliseconds: 0 });
}

function formatRangeValue(range: DateRange, locale?: Locale): string {
  if (!range.from) return '';
  if (!range.to || isSameDay(range.from, range.to)) return format(range.from, 'MMM d, yyyy', { locale });
  return `${format(range.from, 'MMM d, yyyy', { locale })} - ${format(range.to, 'MMM d, yyyy', { locale })}`;
}

export function hasValue(props: DatePickerProps): boolean {
  if (props.mode === 'multiple') return Boolean(props.value?.length);
  if (props.mode === 'range') return Boolean(props.value?.from);
  return Boolean(props.value);
}

export function getTriggerLabel(
  props: DatePickerProps,
  periodOptions: GranularityOptions,
  labels: Required<DatePickerLabels>,
): string {
  const { granularity, locale } = props;
  const { placeholder } = labels;

  if (props.mode === 'multiple') {
    const [first, ...others] = props.value ?? [];
    if (!first) return placeholder;
    if (props.formatValue) return props.formatValue([first, ...others], locale);
    return others.length ? labels.selectedCount.replace('{count}', String(others.length + 1)) : formatDateByGranularity(first, 'day', periodOptions);
  }
  if (props.mode === 'range') {
    if (!props.value?.from) return placeholder;
    if (props.formatValue) return props.formatValue(props.value, locale);
    const unit = granularity && props.navigationUnit && props.navigationUnit !== granularity ? 'day' : granularity;
    return unit
      ? formatRangeByGranularity(props.value, unit, periodOptions)
      : formatRangeValue(props.value, locale);
  }

  if (!props.value) return placeholder;
  if (props.formatValue) return props.formatValue(props.value, locale);
  if (props.showTime && hasDays(granularity)) return format(props.value, 'MMM d, yyyy, p', { locale });
  return formatDateByGranularity(props.value, granularity ?? 'day', periodOptions);
}

export function getYears(range: DatePickerYearRange | undefined): number[] {
  const current = new Date().getFullYear();
  const from = range?.from ?? current - DEFAULT_YEAR_SPAN;
  const to = range?.to ?? current + DEFAULT_YEAR_SPAN;
  return Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
}
