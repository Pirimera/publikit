import { isValidElement, useRef, useState, type ComponentType, type MouseEvent, type ReactNode } from 'react';
import {
  addDays,
  addMonths,
  addYears,
  differenceInCalendarDays,
  format,
  getMonth,
  getYear,
  isSameDay,
  set,
  startOfDay,
  startOfWeek,
  endOfWeek,
  type Locale,
} from 'date-fns';
import { datePattern, firstDayOfWeek } from '@ui-sdk/core/date';
import { createCalendarController } from '@ui-sdk/react/calendar';
import {
  DatePicker as DatePickerPrimitive,
  DatePickerClear,
  DatePickerContent,
  DatePickerInput,
  DatePickerPreset,
  DatePickerTrigger,
  createDatePickerController,
  type DatePickerValue,
} from '@ui-sdk/react/date-picker';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { cn } from '@publikit/utils';
import {
  clampDate,
  clampRange,
  formatDateByGranularity,
  formatRangeByGranularity,
  isPeriodWithinBounds,
  isWithinBounds,
  shiftDateByGranularity,
  shiftRangeByGranularity,
  snapRangeToGranularity,
  type DateBounds,
  type DateRange,
  type DatePickerGranularity,
  type GranularityOptions,
  type WeekStartsOn,
} from './date-granularity';
import { hasUnavailableDay, isUnavailable, nextAvailableDate } from './date-availability';
import { fromISODate, toISODate } from './iso-date';
import { useUiLabels, useComponentLabels } from '../../labels/ui-labels-context';
import { CalendarNavigationContext } from '../../internal/calendar-navigation';
import { FieldValues } from '../../internal/field-values';
import { useDocumentBody } from '../../internal/use-document-body';
import { segmentedInputClassName } from '../../internal/segmented-input-class-names';
import { useFieldTrigger } from '../../internal/use-field-trigger';
import { Calendar, CalendarMonths, type DateMatchers } from '../../parts/calendar';
import { Button } from '../../parts/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../parts/select';
import { TimeInput } from '../../parts/time-input';

export type { DateRange, DatePickerGranularity, WeekStartsOn };

export type DatePickerMode = 'single' | 'range' | 'multiple';

export type DatePickerAlign = 'start' | 'center' | 'end';

/** Trigger shape. `pill` is a compact rounded-full trigger for filter bars. */
export type DatePickerVariant = 'default' | 'pill';

export interface DatePickerClassNames {
  root?: string;
  trigger?: string;
  triggerEmpty?: string;
  triggerSelected?: string;
  icon?: string;
  placeholder?: string;
  value?: string;
  content?: string;
  calendar?: string;
  navButton?: string;
  todayButton?: string;
  clearButton?: string;
  /** One button of `presets`. */
  presetButton?: string;
}

/** A ready-made choice beside the calendar. A function is read each time the popup opens, for dates relative to today. */
export interface DatePickerPresetOption<Value> {
  label: string;
  value: Value | (() => Value);
}

export interface DatePickerLabels {
  /** Text shown when no date is selected. */
  placeholder?: string;
  /** Accessible label for the previous-period button. Default: `Previous`. */
  previous?: string;
  /** Accessible label for the next-period button. Default: `Next`. */
  next?: string;
  /** Label of the Today button when `showToday` is on. Default: `Today`. */
  today?: string;
  /** Accessible name of the clear button when `clearable` is on. Default: `Clear`. */
  clear?: string;
  /** Accessible name of the month select in the popup. Default: `Month`. */
  month?: string;
  /** Accessible name of the year select in the popup. Default: `Year`. */
  year?: string;
  /** Label of the time field when `showTime` is on. Default: `Time`. */
  time?: string;
  /** Accessible name of the first input when `allowInput` is on for a range. Default: `Start date`. */
  start?: string;
  /** Accessible name of the second input when `allowInput` is on for a range. Default: `End date`. */
  end?: string;
  /** Accessible name of the list of `presets`. Default: `Presets`. */
  presets?: string;
  /** What the trigger shows for several dates in `multiple` mode, with `{count}`. Default: `{count} selected`. */
  selectedCount?: string;
}

export interface DatePickerSlots {
  /** Replace the default leading icon. Set `showIcon={false}` to remove it entirely. */
  icon?: ComponentType<{ className?: string }>;
}

export interface DatePickerYearRange {
  from: number;
  to: number;
}

/** A date-fns locale, for hosts and packages that pass one through. */
export type DateLocale = Locale;

interface DatePickerBaseProps {
  /** Hide the popover trigger icon. Default: `true`. */
  showIcon?: boolean;
  /** Disable the trigger. */
  disabled?: boolean;
  /** Lets people open the calendar and look around without changing the value. */
  readOnly?: boolean;
  /**
   * Blocks an empty form submission and sends the focus to the trigger. Inside a `Field`,
   * its `FieldError` shows the problem.
   */
  required?: boolean;
  /** Submits the value with its form as an ISO date, like `2026-10-27`. A range submits both ends under it. Defaults to the name of its `Field`. */
  name?: string;
  /** The id of the form it belongs to, when it isn't inside it. */
  form?: string;
  /** Render a button that empties the value. Default: `false`. */
  clearable?: boolean;
  /**
   * Days that can't be picked, like weekends or holidays, written as `Calendar` takes them: ISO dates,
   * `{ from, to }`, `{ weekday: [0, 6] }`, `{ before }`, `{ after }`, a function, or a list of these.
   * A range can't hold one, Previous and Next skip them for a single day. With a week, month or year
   * `granularity` only presses on the days are blocked: the chosen period may still hold some.
   */
  unavailable?: DateMatchers;
  /** Earliest selectable day. Previous / Next, Today, the month and year grids and snapped periods keep to it too. */
  min?: Date;
  /** Latest selectable day. */
  max?: Date;
  /** Controlled open state. */
  open?: boolean;
  /** Open state change handler (use with `open` for controlled usage). */
  onOpenChange?: (open: boolean) => void;
  /** date-fns locale forwarded to the calendar and default formatters. */
  locale?: Locale;
  /** First day of the week. Defaults to the week start of `locale`, else of the page's language. */
  weekStartsOn?: WeekStartsOn;
  /**
   * Selection unit. When set, picks snap to whole periods, the trigger label is
   * formatted per period, and month/year use dedicated pickers. Unset keeps the
   * plain day calendar.
   */
  granularity?: DatePickerGranularity;
  /**
   * Period used by previous/next when `showNavigation` is on.
   * Defaults to `granularity`, then `day`.
   */
  navigationUnit?: DatePickerGranularity;
  /** Render previous/next buttons that shift the value by one navigation unit. */
  showNavigation?: boolean;
  /**
   * Render a Today button. Single mode jumps to today; range keeps the day
   * count and starts at today unless `getTodayValue` overrides.
   */
  showToday?: boolean;
  /**
   * Show a month and a year select above the day calendar, to jump straight to a date such as a
   * birthday. The years run from `min` to `max`, else over `yearRange`, else ten either side of the
   * year shown.
   */
  showMonthYearSelect?: boolean;
  /**
   * Years offered by month/year pickers. Default: current year ± 10. Given together with
   * `showMonthYearSelect`, days outside these years can't be picked either.
   */
  yearRange?: DatePickerYearRange;
  /** Number each week of the day calendar. See `Calendar`. */
  showWeekNumbers?: boolean;
  /**
   * Type the date, or both ends of a range, in the language's short form, with a button beside it
   * for the calendar. Text that isn't a date, or is one that can't be picked, stays invalid and holds
   * up the form. Needs the day calendar: a week, month or year `granularity`, `showTime` and a custom
   * trigger leave it out.
   */
  allowInput?: boolean;
  /** Number of months to render. Defaults to 1 (single) / 2 (range). */
  numberOfMonths?: number;
  /** Popover alignment relative to the trigger. Default: `start`. */
  align?: DatePickerAlign;
  variant?: DatePickerVariant;
  /** Custom trigger content. Overrides the default formatted label, and names the trigger: give an icon-only one an `aria-label`. */
  children?: ReactNode;
  className?: string;
  classNames?: DatePickerClassNames;
  labels?: DatePickerLabels;
  slots?: DatePickerSlots;
  /** Goes to the trigger, for a `<label htmlFor>`. Inside a `Field` the field gives it. */
  id?: string;
  /** Names the trigger, before the chosen date. */
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
}

export interface DatePickerSingleProps extends DatePickerBaseProps {
  mode?: 'single';
  value?: Date;
  onChange: (value: Date | undefined) => void;
  /** Format the selected date. Defaults to `MMM d, yyyy` (or the granularity format). */
  formatValue?: (date: Date, locale?: Locale) => string;
  /** Close the popover after a date is picked. Default: `true`, or `false` with `showTime`. */
  closeOnSelect?: boolean;
  /**
   * Choose a time below the calendar too. A new day keeps the time, midnight at first, and the
   * popup stays open unless `closeOnSelect` is on. Submits `2026-10-27T14:30`. Needs the day calendar.
   */
  showTime?: boolean;
  /** Ready-made dates beside the calendar. Ones that can't be picked are disabled. */
  presets?: readonly DatePickerPresetOption<Date>[];
  /** Override how Today computes the next single value. */
  getTodayValue?: (current: Date | undefined) => Date;
}

export interface DatePickerRangeProps extends DatePickerBaseProps {
  mode: 'range';
  value?: DateRange;
  onChange: (value: DateRange | undefined) => void;
  /** Format the selected range. Defaults to `MMM d, yyyy - MMM d, yyyy` (or the granularity format). */
  formatValue?: (range: DateRange, locale?: Locale) => string;
  /** Close the popover once both ends of the range are selected. Default: `true`. */
  closeOnSelect?: boolean;
  /** The name the start submits under, instead of `name`. */
  startName?: string;
  /** The name the end submits under, instead of `name`. */
  endName?: string;
  /**
   * Ready-made ranges beside the calendar, such as the last 7 days. `min` and `max` cut them short,
   * and ones that can't be picked are disabled.
   */
  presets?: readonly DatePickerPresetOption<DateRange>[];
  /** Override how Today computes the next range. */
  getTodayValue?: (current: DateRange | undefined) => DateRange;
}

/** Any number of days. The popup stays open, and pressing a chosen day again takes it out. */
export interface DatePickerMultipleProps
  extends Omit<DatePickerBaseProps, 'granularity' | 'navigationUnit' | 'showNavigation' | 'showToday' | 'allowInput'> {
  mode: 'multiple';
  value?: Date[];
  /** The days in order, empty once none is left. */
  onChange: (value: Date[]) => void;
  /** Format the chosen days. Defaults to the date for one, else `labels.selectedCount`. */
  formatValue?: (dates: Date[], locale?: Locale) => string;
  granularity?: undefined;
  navigationUnit?: undefined;
  showNavigation?: false;
  showToday?: false;
  allowInput?: false;
}

export type DatePickerProps = DatePickerSingleProps | DatePickerRangeProps | DatePickerMultipleProps;

const DEFAULT_YEAR_SPAN = 10;

const VARIANT_TRIGGER_CLASS_NAMES: Record<DatePickerVariant, string> = {
  default: 'justify-start gap-2 text-start font-normal',
  pill:
    'h-8 min-w-[140px] gap-2 rounded-full text-sm font-normal focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:border-primary',
};

const VARIANT_SELECTED_CLASS_NAMES: Record<DatePickerVariant, string> = {
  default: '',
  pill: 'border-primary text-primary',
};

function toPickerValue(props: DatePickerProps): DatePickerValue {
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
function hasDays(granularity: DatePickerGranularity | undefined): boolean {
  return !granularity || granularity === 'day';
}

function withTimeOf(date: Date, time: Date): Date {
  return set(date, { hours: time.getHours(), minutes: time.getMinutes(), seconds: 0, milliseconds: 0 });
}

function formatSingle(date: Date, locale?: Locale): string {
  return format(date, 'MMM d, yyyy', { locale });
}

function formatRangeValue(range: DateRange, locale?: Locale): string {
  if (!range.from) return '';
  if (!range.to || isSameDay(range.from, range.to)) return format(range.from, 'MMM d, yyyy', { locale });
  return `${format(range.from, 'MMM d, yyyy', { locale })} - ${format(range.to, 'MMM d, yyyy', { locale })}`;
}

function hasValue(props: DatePickerProps): boolean {
  if (props.mode === 'multiple') return Boolean(props.value?.length);
  if (props.mode === 'range') return Boolean(props.value?.from);
  return Boolean(props.value);
}

function getTriggerLabel(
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
    return others.length ? labels.selectedCount.replace('{count}', String(others.length + 1)) : formatSingle(first, locale);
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
  return granularity
    ? formatDateByGranularity(props.value, granularity, periodOptions)
    : formatSingle(props.value, locale);
}

function getYears(range: DatePickerYearRange | undefined): number[] {
  const current = new Date().getFullYear();
  const from = range?.from ?? current - DEFAULT_YEAR_SPAN;
  const to = range?.to ?? current + DEFAULT_YEAR_SPAN;
  return Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
}

interface PeriodGridProps {
  value: Date | undefined;
  years: number[];
  locale?: Locale;
  bounds: DateBounds;
  readOnly: boolean;
  yearLabel: string;
  onPick: (date: Date) => void;
}

function MonthGrid({ value, years, locale, bounds, readOnly, yearLabel, onPick }: PeriodGridProps) {
  const base = value ?? new Date();
  // The year only turns the page: the value changes when a month is pressed.
  const [shownYear, setShownYear] = useState(() => getYear(clampDate(base, bounds)));

  return (
    <div className="w-[280px] space-y-3 p-3" data-slot="date-picker-month-grid">
      <Select
        value={shownYear.toString()}
        onValueChange={(year) => {
          if (year) setShownYear(Number(year));
        }}
      >
        <SelectTrigger className="w-full" aria-label={yearLabel}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {years.map((year) => (
            <SelectItem
              key={year}
              value={year.toString()}
              disabled={!isPeriodWithinBounds(new Date(year, 0, 1), 'year', bounds)}
            >
              {year}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div className="grid grid-cols-3 gap-2">
        {Array.from({ length: 12 }, (_, month) => {
          const isSelected = Boolean(value) && getYear(base) === shownYear && getMonth(base) === month;
          return (
            <Button
              key={month}
              type="button"
              variant={isSelected ? 'default' : 'outline'}
              size="sm"
              className="h-9 text-xs"
              aria-pressed={isSelected}
              disabled={readOnly || !isPeriodWithinBounds(new Date(shownYear, month, 1), 'month', bounds)}
              // Jump straight to the target month so an intermediate February cannot shorten the day.
              onClick={() => onPick(addMonths(base, (shownYear - getYear(base)) * 12 + month - getMonth(base)))}
            >
              {format(new Date(shownYear, month, 1), 'MMM', { locale })}
            </Button>
          );
        })}
      </div>
    </div>
  );
}

function YearGrid({ value, years, bounds, readOnly, onPick }: PeriodGridProps) {
  const base = value ?? new Date();

  return (
    <div className="w-[280px] p-3" data-slot="date-picker-year-grid">
      <div className="grid grid-cols-4 gap-2">
        {years.map((year) => (
          <Button
            key={year}
            type="button"
            variant={value && getYear(value) === year ? 'default' : 'outline'}
            size="sm"
            className="h-9 text-xs"
            aria-pressed={Boolean(value) && getYear(base) === year}
            disabled={readOnly || !isPeriodWithinBounds(new Date(year, 0, 1), 'year', bounds)}
            onClick={() => onPick(addYears(base, year - getYear(base)))}
          >
            {year}
          </Button>
        ))}
      </div>
    </div>
  );
}

interface PresetListProps {
  label: string;
  /** Read when the popup shows, so relative dates are right each time. */
  read: () => { label: string; value: DatePickerValue }[];
  className?: string;
}

function PresetList({ label, read, className }: PresetListProps) {
  return (
    <div
      role="group"
      aria-label={label}
      data-slot="date-picker-presets"
      // Wraps to the width of the calendar on a phone instead of widening the popup.
      className="flex w-0 min-w-full flex-wrap gap-1 border-b p-2 sm:w-auto sm:min-w-0 sm:flex-col sm:flex-nowrap sm:border-b-0 sm:border-e"
    >
      {read().map((preset) => (
        <DatePickerPreset
          key={preset.label}
          value={preset.value}
          render={<Button type="button" variant="ghost" size="sm" />}
          className={cn('justify-start font-normal data-[selected]:bg-accent data-[selected]:text-accent-foreground', className)}
        >
          {preset.label}
        </DatePickerPreset>
      ))}
    </div>
  );
}

function defaultTodaySingle(): Date {
  return startOfDay(new Date());
}

/** Same day count as `current`, starting at today. Empty → today alone. */
function defaultTodayRange(current: DateRange | undefined): DateRange {
  const today = startOfDay(new Date());
  if (!current?.from) return { from: today, to: today };
  const end = current.to ?? current.from;
  const spanDays = Math.max(0, differenceInCalendarDays(end, current.from));
  return { from: today, to: addDays(today, spanDays) };
}

/**
 * Popover-triggered date picker built on the UI SDK Date Picker.
 *
 * Supports single-date and range selection via `mode`, optional period
 * `granularity` (day / week / month / year) with previous/next navigation,
 * a Today control, slot-aware styling, custom triggers, and pluggable
 * formatters. Domain-agnostic and package-ready: pass a `locale` for localized
 * formatting.
 */
export function DatePicker(props: DatePickerProps) {
  const {
    showIcon = true,
    disabled: disabledProp,
    readOnly = false,
    required = false,
    clearable = false,
    open,
    onOpenChange,
    locale,
    weekStartsOn: weekStartsOnProp,
    granularity,
    navigationUnit,
    showNavigation = false,
    showToday = false,
    showMonthYearSelect = false,
    showWeekNumbers = false,
    allowInput = false,
    yearRange,
    numberOfMonths,
    align = 'start',
    variant = 'default',
    children,
    className,
    classNames,
    labels: labelsProp,
    slots,
  } = props;
  const labels = useComponentLabels('datePicker', labelsProp);

  const baseLabels = useUiLabels();
  // Keep the first render independent of the server's system locale.
  const body = useDocumentBody();
  const weekStartsOn = (weekStartsOnProp ??
    locale?.options?.weekStartsOn ??
    (body ? firstDayOfWeek(body.ownerDocument.documentElement.lang || undefined) : 1)) as WeekStartsOn;
  const periodOptions: GranularityOptions = { locale, weekStartsOn };
  const bounds: DateBounds = { min: props.min, max: props.max };
  const triggerLabel = getTriggerLabel(props, periodOptions, labels);
  const chooseLabel = props.mode === 'range' || props.mode === 'multiple' ? baseLabels.chooseDates : baseLabels.chooseDate;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const field = useFieldTrigger(
    {
      id: props.id,
      'aria-label': props['aria-label'],
      'aria-labelledby': props['aria-labelledby'],
      'aria-describedby': props['aria-describedby'],
      ref: triggerRef,
    },
    triggerLabel,
    disabledProp,
  );
  const { disabled } = field;
  const isOpen = !disabled && (open ?? field.open);
  const setOpen = (next: boolean) => {
    if (open === undefined) field.setOpen(next);
    onOpenChange?.(next);
  };

  const [controller] = useState(createDatePickerController);
  const [daysController] = useState(createCalendarController);
  const inputBoxRef = useRef<HTMLDivElement>(null);
  const selected = hasValue(props);
  const Icon = slots?.icon ?? CalendarIcon;
  const usesPeriodDropdown = granularity === 'month' || granularity === 'year';
  const defaultMonths =
    props.mode === 'range' && !usesPeriodDropdown ? 2 : 1;
  const months = numberOfMonths ?? defaultMonths;
  const years = getYears(yearRange);
  const navUnit = navigationUnit ?? granularity ?? 'day';
  // A whole period may hold unavailable days: they only limit what can be pressed.
  const unavailable = hasDays(granularity) ? props.unavailable : undefined;
  const single = props.mode === 'range' || props.mode === 'multiple' ? null : props;
  const timed = Boolean(single?.showTime) && hasDays(granularity);
  const typed = allowInput && hasDays(granularity) && !timed && children == null;
  const closeOnSelect = props.mode === 'multiple' ? false : (props.closeOnSelect ?? !timed);
  const handleValueChange = (next: DatePickerValue) => {
    if (props.mode === 'multiple') {
      // Only the clear button reaches the picker around the calendar.
      if (next === null) props.onChange([]);
      return;
    }
    if (props.mode === 'range') {
      const range: DateRange | undefined = Array.isArray(next)
        ? { from: fromISODate(next[0]), to: fromISODate(next[1]) }
        : undefined;
      const snapped = granularity ? snapRangeToGranularity(range, granularity, periodOptions) : range;
      props.onChange(snapped && clampRange(snapped, bounds));
      return;
    }
    const day = typeof next === 'string' ? fromISODate(next) : undefined;
    const date = day && timed && props.value ? withTimeOf(day, props.value) : day;
    props.onChange(date && granularity === 'week' ? clampDate(startOfWeek(date, periodOptions), bounds) : date);
  };

  /** What a step or Today would select, or null when all of it is outside `min` and `max`. */
  const withinBounds = (range: DateRange): DateRange | null => {
    const { from } = range;
    if (!from || !isWithinBounds(from, range.to ?? from, bounds)) return null;
    const clamped = clampRange(range, bounds);
    const start = clamped.from ?? from;
    return hasUnavailableDay(start, clamped.to ?? start, unavailable) ? null : clamped;
  };

  const steppedRange = (current: DateRange | undefined, step: number): DateRange | null => {
    if (!current?.from) {
      const now = new Date();
      return withinBounds({ from: now, to: now });
    }
    const shifted = shiftRangeByGranularity(current, navUnit, step, periodOptions);
    // Rebuild whole periods only when stepping by that period. A one-day shift of a week spans two weeks.
    if (navUnit !== granularity) return withinBounds(shifted);
    return withinBounds(snapRangeToGranularity(shifted, granularity, periodOptions) ?? shifted);
  };

  const steppedDate = (current: Date | undefined, step: number): Date | null => {
    const shifted = current ? shiftDateByGranularity(current, navUnit, step) : new Date();
    const next = unavailable ? nextAvailableDate(shifted, step, unavailable, bounds) : shifted;
    if (!next) return null;
    return isPeriodWithinBounds(next, granularity ?? 'day', bounds, periodOptions) ? clampDate(next, bounds) : null;
  };

  const canStep = (step: number) =>
    (props.mode === 'range' ? steppedRange(props.value, step) : steppedDate(single?.value, step)) !== null;

  const navigate = (step: number) => (event: MouseEvent) => {
    event.stopPropagation();
    if (props.mode === 'range') {
      const next = steppedRange(props.value, step);
      if (next) props.onChange(next);
      return;
    }
    const next = steppedDate(single?.value, step);
    if (next) single?.onChange(next);
  };

  const todayTarget = () => {
    if (props.mode === 'range') {
      const range = props.getTodayValue?.(props.value) ?? defaultTodayRange(props.value);
      const next = withinBounds(range);
      return next && (() => props.onChange(next));
    }
    const today = defaultTodaySingle();
    const day = single?.getTodayValue?.(single.value) ?? (timed && single?.value ? withTimeOf(today, single.value) : today);
    return isWithinBounds(day, day, bounds) && !isUnavailable(day, unavailable) ? () => single?.onChange(day) : null;
  };

  const jumpToday = (event: MouseEvent) => {
    event.stopPropagation();
    todayTarget()?.();
  };

  const limitsYears = usesPeriodDropdown || (showMonthYearSelect && yearRange !== undefined);
  const min = props.min
    ? toISODate(props.min)
    : limitsYears
      ? `${years[0] ?? getYear(new Date())}-01-01`
      : undefined;
  const max = props.max
    ? toISODate(props.max)
    : limitsYears
      ? `${years[years.length - 1] ?? getYear(new Date())}-12-31`
      : undefined;

  const selectedWeek =
    granularity === 'week' && single?.value
      ? {
          from: toISODate(startOfWeek(single.value, periodOptions)),
          to: toISODate(endOfWeek(single.value, periodOptions)),
        }
      : null;

  const renderContent = () => {
    if (props.mode === 'multiple') {
      return (
        <Calendar
          mode="multiple"
          controller={daysController}
          value={(props.value ?? []).map(toISODate)}
          onValueChange={(days) => {
            if (Array.isArray(days)) props.onChange(days.map(fromISODate));
          }}
          min={min}
          max={max}
          unavailable={props.unavailable}
          readOnly={readOnly}
          locale={locale?.code}
          weekStartsOn={weekStartsOn}
          weekdayFormat="short"
          months={months}
          showMonthYearSelect={showMonthYearSelect}
          showWeekNumbers={showWeekNumbers}
          selectLabels={labels}
          className={classNames?.calendar}
        />
      );
    }
    if (single && (granularity === 'month' || granularity === 'year')) {
      const Grid = granularity === 'month' ? MonthGrid : YearGrid;
      return (
        <Grid
          // Each opening starts from the selected year.
          key={String(isOpen)}
          value={single.value}
          years={years}
          locale={locale}
          bounds={bounds}
          readOnly={readOnly}
          yearLabel={labels.year}
          onPick={(date) => {
            single.onChange(clampDate(date, bounds));
            if (closeOnSelect) setOpen(false);
          }}
        />
      );
    }

    return (
      <div className={cn('p-3', classNames?.calendar)}>
        <CalendarMonths
          months={months}
          showMonthYearSelect={granularity === 'year' ? 'year' : showMonthYearSelect || granularity === 'month'}
          selectLabels={labels}
          hideWeekdays={props.mode === 'range' && granularity === 'year'}
          showWeekNumbers={showWeekNumbers && !usesPeriodDropdown}
          dayClassName={
            selectedWeek
              ? (day) => (day.date >= selectedWeek.from && day.date <= selectedWeek.to ? 'bg-primary/10' : undefined)
              : undefined
          }
        />
      </div>
    );
  };

  const readPresets = () => {
    if (props.mode === 'multiple') return [];
    if (props.mode === 'range') {
      return (props.presets ?? []).map(({ label, value }) => {
        const range = typeof value === 'function' ? value() : value;
        const whole = granularity ? (snapRangeToGranularity(range, granularity, periodOptions) ?? range) : range;
        const { from, to } = withinBounds(whole) ?? whole;
        return { label, value: from ? ([toISODate(from), toISODate(to ?? from)] as [string, string]) : null };
      });
    }
    return (props.presets ?? []).map(({ label, value }) => ({
      label,
      value: toISODate(typeof value === 'function' ? value() : value),
    }));
  };
  const hasPresets = props.mode !== 'multiple' && Boolean(props.presets?.length);

  const renderTime = () =>
    single && timed ? (
      <div className="flex items-center justify-between gap-3 border-t p-3" data-slot="date-picker-time">
        <span className="text-sm" aria-hidden="true">
          {labels.time}
        </span>
        <TimeInput
          aria-label={labels.time}
          className="h-9 w-auto"
          locale={locale?.code}
          value={single.value ? format(single.value, 'HH:mm') : null}
          onValueChange={(time) => {
            const [hours, minutes] = (time ?? '').split(':').map(Number);
            if (single.value && hours !== undefined && minutes !== undefined) {
              single.onChange(set(single.value, { hours, minutes, seconds: 0, milliseconds: 0 }));
            }
          }}
          // A time alone is not a value.
          disabled={!single.value}
          readOnly={readOnly}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return;
            // The popup sits inside the form, which Enter would submit.
            event.preventDefault();
            setOpen(false);
          }}
        />
      </div>
    ) : null;

  const triggerAriaLabel = field.props['aria-label'] ?? `${chooseLabel}, ${triggerLabel}`;

  const showClear = clearable && !disabled && !readOnly;
  const hasControls = showNavigation || showToday || clearable;

  const navButtonClassName = cn(
    'h-8 w-8 rounded-full p-0 hover:bg-muted',
    classNames?.navButton,
  );

  const renderInput = () => {
    const range = props.mode === 'range';
    const fieldNames = field.props['aria-labelledby']?.split(' ').filter((id) => id !== field.props.id).join(' ');
    const placeholder = body || locale
      ? datePattern(locale?.code ?? (body?.ownerDocument.documentElement.lang || undefined)).placeholder
      : undefined;
    const inputProps = {
      placeholder,
      'aria-required': required || undefined,
      className:
        'w-[11.5ch] min-w-0 bg-transparent outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed',
    };
    const named = field.inField || props.id || props['aria-labelledby'];
    return (
      <div
        ref={inputBoxRef}
        {...(range
          ? { role: 'group', 'aria-label': props['aria-label'], 'aria-labelledby': props['aria-label'] ? undefined : fieldNames }
          : {})}
        className={cn(
          segmentedInputClassName,
          'w-fit gap-1 py-0 pe-1',
          variant === 'pill' && 'h-8 rounded-full text-sm',
          disabled && 'cursor-not-allowed opacity-50',
          classNames?.trigger,
          selected ? classNames?.triggerSelected : classNames?.triggerEmpty,
          !hasControls && className,
        )}
        data-slot="date-picker-input"
      >
        <DatePickerInput
          {...inputProps}
          id={props.id}
          aria-label={range ? labels.start : (props['aria-label'] ?? (named ? undefined : chooseLabel))}
          aria-labelledby={range ? undefined : props['aria-labelledby']}
          aria-describedby={props['aria-describedby']}
        />
        {range ? (
          <>
            <span className="text-muted-foreground" aria-hidden="true">
              –
            </span>
            <DatePickerInput {...inputProps} end aria-label={labels.end} aria-describedby={props['aria-describedby']} />
          </>
        ) : null}
        <DatePickerTrigger
          ref={triggerRef}
          render={<Button type="button" variant="ghost" size="sm" />}
          className="h-7 w-7 shrink-0 rounded p-0"
          aria-label={selected ? `${chooseLabel}, ${triggerLabel}` : chooseLabel}
        >
          <Icon className={cn('h-4 w-4 opacity-70', classNames?.icon)} data-slot="date-picker-icon" />
        </DatePickerTrigger>
      </div>
    );
  };

  // A custom trigger is named by its own content or label: the empty one clears UI SDK's English default.
  const trigger = typed ? (
    renderInput()
  ) : isValidElement<{ 'aria-label'?: string }>(children) ? (
    <DatePickerTrigger {...field.props} render={children} aria-label={field.props['aria-label'] ?? children.props['aria-label'] ?? ''} />
  ) : (
    <DatePickerTrigger
      {...field.props}
      render={
        <Button
          type="button"
          variant="outline"
          size={variant === 'pill' ? 'sm' : undefined}
          className={cn(
            VARIANT_TRIGGER_CLASS_NAMES[variant],
            !selected && variant === 'default' && 'text-muted-foreground',
            selected && VARIANT_SELECTED_CLASS_NAMES[variant],
            classNames?.trigger,
            selected ? classNames?.triggerSelected : classNames?.triggerEmpty,
            !hasControls && className,
          )}
          data-selected={selected}
        />
      }
      aria-label={children == null ? triggerAriaLabel : (field.props['aria-label'] ?? '')}
    >
      {children ?? (
        <>
          {showIcon && (
            <Icon className={cn('h-4 w-4 shrink-0 opacity-70', classNames?.icon)} data-slot="date-picker-icon" />
          )}
          <span
            className={cn('truncate', selected ? classNames?.value : classNames?.placeholder)}
            data-slot="date-picker-label"
          >
            {triggerLabel}
          </span>
        </>
      )}
    </DatePickerTrigger>
  );

  const picker = (
    <DatePickerPrimitive
      controller={controller}
      mode={props.mode === 'range' ? 'range' : 'single'}
      value={toPickerValue(props)}
      onValueChange={handleValueChange}
      open={isOpen}
      onOpenChange={setOpen}
      closeOnSelect={closeOnSelect}
      disabled={disabled}
      readOnly={readOnly}
      unavailable={props.unavailable}
      // `required` follows the value here too: without a name the picker has no form input to tell a `Field` of a pressed day.
      required={typed && required && !selected}
      // The picker submits a date, so a time and several days are submitted below. An empty name also keeps it from taking its field's.
      name={timed || props.mode === 'multiple' ? '' : props.name}
      startName={props.mode === 'range' ? props.startName : undefined}
      endName={props.mode === 'range' ? props.endName : undefined}
      form={props.form}
      locale={locale?.code}
      weekStartsOn={weekStartsOn}
      months={months}
      min={min}
      max={max}
      className="contents"
    >
      {trigger}
      {single && timed ? (
        <FieldValues
          name={props.name ?? field.name}
          value={single.value && format(single.value, "yyyy-MM-dd'T'HH:mm")}
          disabled={disabled}
          form={props.form}
        />
      ) : null}
      {props.mode === 'multiple' ? (
        <FieldValues
          name={props.name ?? field.name}
          value={props.value?.map(toISODate)}
          disabled={disabled}
          form={props.form}
        />
      ) : null}
      {required && !typed && !disabled && !readOnly ? (
        // A button can't be required, so this one holds the constraint and passes the focus on.
        // `required` follows the value, which is how a `Field` notices that it was filled.
        <select
          className="pointer-events-none sr-only"
          tabIndex={-1}
          aria-hidden="true"
          aria-required="true"
          required={!selected}
          form={props.form}
          onFocus={() => triggerRef.current?.focus()}
        >
          <option value="" />
        </select>
      ) : null}
      {showClear ? (
        <DatePickerClear
          render={<Button type="button" variant="ghost" size="sm" />}
          // Keeps its place while empty, so the buttons beside it don't move.
          className={cn(navButtonClassName, 'data-[empty]:invisible', classNames?.clearButton)}
          aria-label={labels.clear}
          onClick={typed ? undefined : () => triggerRef.current?.focus()}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </DatePickerClear>
      ) : null}
      <DatePickerContent
        align={align}
        sideOffset={4}
        aria-label={chooseLabel}
        anchor={typed ? { getBoundingClientRect: () => inputBoxRef.current?.getBoundingClientRect() ?? new DOMRect() } : undefined}
        onFocus={(event) => {
          // The picker looks for a day of its own to focus. Several days are in a calendar it doesn't know.
          if (props.mode === 'multiple' && event.target === event.currentTarget) daysController.focus();
        }}
        className={cn(
          'm-0 rounded-md border bg-popover p-0 text-popover-foreground shadow-md outline-none transition-[opacity,scale] duration-150 data-[starting-style]:scale-95 data-[starting-style]:opacity-0 data-[ending-style]:scale-95 data-[ending-style]:opacity-0 motion-reduce:transition-none',
          classNames?.content,
        )}
      >
        <CalendarNavigationContext value={{ controller, min, max }}>
          <div className={cn(hasPresets && 'flex flex-col sm:flex-row')}>
            {hasPresets ? (
              <PresetList key={String(isOpen)} label={labels.presets} read={readPresets} className={classNames?.presetButton} />
            ) : null}
            <div>
              {renderContent()}
              {renderTime()}
            </div>
          </div>
        </CalendarNavigationContext>
      </DatePickerContent>
    </DatePickerPrimitive>
  );

  if (!hasControls) return picker;

  return (
    <div
      className={cn('flex items-center gap-0.5', classNames?.root, className)}
      data-slot="date-picker"
    >
      {showNavigation ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={navButtonClassName}
          disabled={disabled || readOnly || !canStep(-1)}
          onClick={navigate(-1)}
          aria-label={labels.previous}
        >
          <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
        </Button>
      ) : null}
      {picker}
      {showNavigation ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={navButtonClassName}
          disabled={disabled || readOnly || !canStep(1)}
          onClick={navigate(1)}
          aria-label={labels.next}
        >
          <ChevronRight className="h-4 w-4 rtl:rotate-180" />
        </Button>
      ) : null}
      {showToday ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className={cn(classNames?.todayButton)}
          disabled={disabled || readOnly || (Boolean(bounds.min || bounds.max || unavailable) && !todayTarget())}
          onClick={jumpToday}
        >
          {labels.today}
        </Button>
      ) : null}
    </div>
  );
}

DatePicker.displayName = 'DatePicker';
