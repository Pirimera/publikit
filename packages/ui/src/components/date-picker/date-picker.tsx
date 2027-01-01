import { isValidElement, useRef, useState, type MouseEvent } from 'react';
import { endOfWeek, format, getYear, startOfWeek } from 'date-fns';
import { datePattern, firstDayOfWeek } from '@ui-sdk/core/date';
import { createCalendarController } from '@ui-sdk/react/calendar';
import {
  DatePicker as DatePickerPrimitive,
  DatePickerClear,
  DatePickerContent,
  DatePickerTrigger,
  createDatePickerController,
  type DatePickerValue,
} from '@ui-sdk/react/date-picker';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { cn } from '@publikit/utils';
import { CalendarNavigationContext } from '../../internal/calendar-navigation';
import { FieldValues } from '../../internal/field-values';
import { useDocumentBody } from '../../internal/use-document-body';
import { useFieldTrigger } from '../../internal/use-field-trigger';
import { useComponentLabels, useUiLabels } from '../../labels/ui-labels-context';
import { Button } from '../../parts/button';
import { Calendar, CalendarMonths } from '../../parts/calendar';
import { isUnavailable } from './date-availability';
import {
  clampDate,
  clampRange,
  isWithinBounds,
  snapRangeToGranularity,
  type DateBounds,
  type DateRange,
  type GranularityOptions,
  type WeekStartsOn,
} from './date-granularity';
import type { DatePickerProps, DatePickerVariant } from './date-picker-types';
import { getTriggerLabel, getYears, hasDays, hasValue, toPickerValue, withTimeOf } from './date-picker-value';
import { pickableRange, stepDate, stepRange, today, todayRange, type StepRules } from './date-steps';
import { fromISODate, toISODate } from './iso-date';
import { MonthGrid, YearGrid } from './period-grids';
import { PresetList } from './preset-list';
import { TimeField } from './time-field';
import { TypedDateBox } from './typed-date-box';

const VARIANT_TRIGGER_CLASS_NAMES: Record<DatePickerVariant, string> = {
  default: 'justify-start gap-2 text-start font-normal',
  pill:
    'h-8 min-w-[140px] gap-2 rounded-full text-sm font-normal focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:border-primary',
};

const VARIANT_SELECTED_CLASS_NAMES: Record<DatePickerVariant, string> = {
  default: '',
  pill: 'border-primary text-primary',
};

/**
 * Popover-triggered date picker built on the UI SDK Date Picker.
 *
 * Picks a date, a range or several days via `mode`, with optional period
 * `granularity` (day / week / month / year), previous/next navigation, a Today
 * control, presets, typing, a time, slot-aware styling, custom triggers, and
 * pluggable formatters. Domain-agnostic and package-ready: pass a `locale` for localized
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

  const navUnit = navigationUnit ?? granularity ?? 'day';
  const rules: StepRules = { unit: navUnit, granularity, periodOptions, bounds, unavailable };
  const canStep = (step: number) =>
    (props.mode === 'range' ? stepRange(props.value, step, rules) : stepDate(single?.value, step, rules)) !== null;

  const navigate = (step: number) => (event: MouseEvent) => {
    event.stopPropagation();
    if (props.mode === 'range') {
      const next = stepRange(props.value, step, rules);
      if (next) props.onChange(next);
      return;
    }
    const next = stepDate(single?.value, step, rules);
    if (next) single?.onChange(next);
  };

  const todayTarget = () => {
    if (props.mode === 'range') {
      const range = props.getTodayValue?.(props.value) ?? todayRange(props.value);
      const next = pickableRange(range, rules);
      return next && (() => props.onChange(next));
    }
    const day = single?.getTodayValue?.(single.value) ?? (timed && single?.value ? withTimeOf(today(), single.value) : today());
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
        const { from, to } = pickableRange(whole, rules) ?? whole;
        return { label, value: from ? ([toISODate(from), toISODate(to ?? from)] as [string, string]) : null };
      });
    }
    return (props.presets ?? []).map(({ label, value }) => {
      const day = typeof value === 'function' ? value() : value;
      // Pressed once its week is chosen, which is held as the first day of it.
      const snaps = granularity === 'week' && isWithinBounds(day, day, bounds);
      return { label, value: toISODate(snaps ? clampDate(startOfWeek(day, periodOptions), bounds) : day) };
    });
  };
  const hasPresets = props.mode !== 'multiple' && Boolean(props.presets?.length);

  const triggerAriaLabel = field.props['aria-label'] ?? `${chooseLabel}, ${triggerLabel}`;

  const showClear = clearable && !disabled && !readOnly;
  const hasControls = showNavigation || showToday || clearable;

  const navButtonClassName = cn(
    'h-8 w-8 rounded-full p-0 hover:bg-muted',
    classNames?.navButton,
  );

  const renderTypedBox = () => {
    const range = props.mode === 'range';
    // The group of a range takes the field's name. A lone input joins the field itself.
    const groupNames = field.props['aria-labelledby']?.split(' ').filter((id) => id !== field.props.id).join(' ');
    const named = field.inField || props.id || props['aria-labelledby'];
    const language = locale?.code ?? (body?.ownerDocument.documentElement.lang || undefined);
    return (
      <TypedDateBox
        ref={inputBoxRef}
        id={props.id}
        aria-label={props['aria-label'] ?? (range || named ? undefined : chooseLabel)}
        aria-labelledby={range && !props['aria-label'] ? groupNames : props['aria-labelledby']}
        aria-describedby={props['aria-describedby']}
        ends={range ? labels : undefined}
        // Unknown on the server without a locale.
        placeholder={body || locale ? datePattern(language).placeholder : undefined}
        required={required}
        disabled={disabled}
        variant={variant}
        className={cn(
          classNames?.trigger,
          selected ? classNames?.triggerSelected : classNames?.triggerEmpty,
          !hasControls && className,
        )}
      >
        <DatePickerTrigger
          ref={triggerRef}
          render={<Button type="button" variant="ghost" size="sm" />}
          className="h-7 w-7 shrink-0 rounded p-0"
          aria-label={selected ? `${chooseLabel}, ${triggerLabel}` : chooseLabel}
        >
          <Icon className={cn('h-4 w-4 opacity-70', classNames?.icon)} data-slot="date-picker-icon" />
        </DatePickerTrigger>
      </TypedDateBox>
    );
  };

  // A custom trigger is named by its own content or label: the empty one clears UI SDK's English default.
  const trigger = typed ? (
    renderTypedBox()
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
              {single && timed ? (
                <TimeField
                  label={labels.time}
                  value={single.value}
                  onChange={single.onChange}
                  onEnter={() => setOpen(false)}
                  readOnly={readOnly}
                  locale={locale}
                />
              ) : null}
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
