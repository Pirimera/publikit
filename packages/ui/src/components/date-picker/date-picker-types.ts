import type { ComponentType, ReactNode } from 'react';
import type { Locale } from 'date-fns';
import type { DateMatchers } from '../../parts/calendar';
import type { DatePickerGranularity, DateRange, WeekStartsOn } from './date-granularity';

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
   * up the form. `formatValue` has no effect on it. Needs the day calendar: a week, month or year
   * `granularity`, `showTime` and a custom trigger leave it out.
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
  /** Ready-made dates beside the calendar. Ones that can't be picked are disabled. With `showTime` they keep the time, as days do. */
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
  closeOnSelect?: false;
  getTodayValue?: undefined;
  presets?: undefined;
  granularity?: undefined;
  navigationUnit?: undefined;
  showNavigation?: false;
  showToday?: false;
  allowInput?: false;
}

export type DatePickerProps = DatePickerSingleProps | DatePickerRangeProps | DatePickerMultipleProps;
