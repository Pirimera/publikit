import * as React from 'react';
import {
  Calendar as CalendarPrimitive,
  CalendarDay,
  CalendarGrid,
  CalendarHeading,
  CalendarNext,
  CalendarPrevious,
  CalendarWeekday,
  CalendarWeekdays,
  CalendarWeeks,
  createCalendarController,
  type CalendarDayState,
} from '@ui-sdk/react/calendar';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@publikit/utils';
import { CalendarNavigationContext } from '../../internal/calendar-navigation';
import { useUiLabels } from '../../labels/ui-labels-context';
import { buttonVariants } from '../button';
import { CalendarPeriodSelect } from './calendar-period-select';

export type {
  CalendarDayState,
  CalendarValue,
  DateMatchers,
  ISOMonth,
} from '@ui-sdk/react/calendar';

const stepClassName = cn(
  buttonVariants({ variant: 'outline' }),
  'absolute size-7 bg-transparent p-0 opacity-50 hover:opacity-100 data-[disabled]:pointer-events-none data-[disabled]:opacity-25',
);

/** Day cell look; range ends stay primary while the days between take the accent. */
const calendarDayClassName = cn(
  'relative size-9 cursor-default rounded-md p-0 text-center text-sm outline-none transition-colors',
  'hover:bg-accent/20 focus-visible:ring-2 focus-visible:ring-ring',
  'data-[today]:font-semibold data-[today]:text-primary',
  // Adjacent days remain selectable. Only disabled dates should be dimmed.
  'data-[outside]:text-muted-foreground',
  'data-[disabled]:pointer-events-none data-[disabled]:text-muted-foreground data-[disabled]:opacity-50',
  'data-[preview]:bg-accent/20 data-[range-middle]:rounded-none data-[range-middle]:bg-accent/20 data-[range-middle]:text-foreground',
  'data-[selected]:not-data-[range-middle]:bg-primary data-[selected]:not-data-[range-middle]:text-primary-foreground',
  'data-[range-start]:not-data-[range-end]:rounded-e-none data-[range-end]:not-data-[range-start]:rounded-s-none',
);

export interface CalendarMonthsProps {
  /** How many month grids to render; match the root's `months`. */
  months?: number;
  /** Extra classes per day, like a mark on days that hold events. */
  dayClassName?: (day: CalendarDayState) => string | undefined;
  /**
   * Replaces the visible heading between Previous and Next, e.g. month / year selects.
   * The month heading stays in the DOM (visually hidden) because it names the grid.
   */
  heading?: React.ReactNode;
  /**
   * Shows a month and a year select as the heading, to jump straight to a date. The years run
   * from the root's `min` to `max`, or ten either side of the year shown. With several months
   * the selects turn the first, and each grid gets its own caption. `'year'` leaves the month
   * select out. `heading` replaces them. Needs this package's `Calendar` or `DatePicker` around it.
   */
  showMonthYearSelect?: boolean | 'year';
  /** Names of the two selects. Default to `labels.datePicker.month` and `labels.datePicker.year`. */
  selectLabels?: { month?: string; year?: string };
  /** Hide the weekday header row. */
  hideWeekdays?: boolean;
}

/**
 * The styled heading, Previous / Next (named by `labels.previousMonth` /
 * `labels.nextMonth`) and a grid per month. Renders inside a Calendar or a
 * UI SDK Date Picker's content.
 */
function CalendarMonths({
  months = 1,
  dayClassName,
  heading: headingProp,
  showMonthYearSelect = false,
  selectLabels,
  hideWeekdays = false,
}: CalendarMonthsProps) {
  const labels = useUiLabels();
  const showSelects = Boolean(showMonthYearSelect) && !headingProp;
  const heading = showSelects ? (
    <div className="flex max-w-[calc(100%-4.5rem)] items-center gap-1">
      {showMonthYearSelect === 'year' ? null : (
        <CalendarPeriodSelect kind="month" label={selectLabels?.month ?? labels.datePicker.month} />
      )}
      <CalendarPeriodSelect kind="year" label={selectLabels?.year ?? labels.datePicker.year} />
    </div>
  ) : (
    headingProp
  );
  return (
    <>
      <div className="relative flex h-7 items-center justify-center">
        <CalendarPrevious className={cn(stepClassName, 'start-1')} aria-label={labels.previousMonth}>
          <ChevronLeft className="size-4 rtl:rotate-180" aria-hidden />
        </CalendarPrevious>
        {heading ? (
          <>
            <CalendarHeading className="sr-only" />
            {heading}
          </>
        ) : (
          <CalendarHeading className="m-0 text-sm font-medium" />
        )}
        <CalendarNext className={cn(stepClassName, 'end-1')} aria-label={labels.nextMonth}>
          <ChevronRight className="size-4 rtl:rotate-180" aria-hidden />
        </CalendarNext>
      </div>
      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start">
        {Array.from({ length: months }, (_, offset) => (
          <CalendarGrid key={offset} offset={offset} className="border-collapse">
            {(grid) => (
              <>
                {showSelects && months > 1 ? (
                  // The grid is already named by its month.
                  <caption className="pb-2 text-sm font-medium" aria-hidden="true">
                    {grid.label}
                  </caption>
                ) : null}
                {hideWeekdays ? null : (
                  <CalendarWeekdays>
                    {(index) => (
                      <CalendarWeekday
                        index={index}
                        className="size-9 p-0 text-[0.8rem] font-normal text-muted-foreground"
                      />
                    )}
                  </CalendarWeekdays>
                )}
                <CalendarWeeks>
                  {(cell) => (
                    <CalendarDay
                      value={cell.date}
                      className={(day) => cn(calendarDayClassName, dayClassName?.(day))}
                    />
                  )}
                </CalendarWeeks>
              </>
            )}
          </CalendarGrid>
        ))}
      </div>
    </>
  );
}

export type CalendarProps = React.ComponentProps<typeof CalendarPrimitive> &
  Pick<CalendarMonthsProps, 'dayClassName' | 'showMonthYearSelect'>;

/**
 * Months of days with one tab stop. Pass children to compose the UI SDK parts yourself.
 * Weekday headers default to `weekdayFormat="narrow"` so every locale fits a day column
 * (screen readers still hear full names).
 */
function Calendar({
  className,
  dayClassName,
  showMonthYearSelect,
  months = 1,
  weekdayFormat = 'narrow',
  controller: controllerProp,
  children,
  ...props
}: CalendarProps) {
  const [ownController] = React.useState(createCalendarController);
  const controller = controllerProp ?? ownController;
  const { min, max } = props;
  const navigation = React.useMemo(() => ({ controller, min, max }), [controller, min, max]);
  return (
    <CalendarNavigationContext value={navigation}>
      <CalendarPrimitive
        months={months}
        weekdayFormat={weekdayFormat}
        controller={controller}
        className={cn('w-fit p-3', className)}
        {...props}
      >
        {children ?? (
          <CalendarMonths months={months} dayClassName={dayClassName} showMonthYearSelect={showMonthYearSelect} />
        )}
      </CalendarPrimitive>
    </CalendarNavigationContext>
  );
}

export { Calendar, CalendarMonths };
