import { useState } from 'react';
import { addDays, format, startOfMonth } from 'date-fns';
import {
  Button,
  Calendar,
  CalendarMonths,
  fromISODate,
  toISODate,
  toISOMonth,
  type CalendarValue,
} from '@publikit/ui';
import { defineDemo, usePreviewEnv } from '../../kit';

const NOW = new Date();
const TODAY = toISODate(NOW);
const MONTH_START = startOfMonth(NOW);
const day = (offset: number) => toISODate(addDays(MONTH_START, offset));

function describe(value: CalendarValue): string {
  if (value === null) {
    return 'nothing selected';
  }
  return Array.isArray(value) ? value.join(' → ') || 'nothing selected' : String(value);
}

function Single() {
  const { locale } = usePreviewEnv();
  const [value, setValue] = useState<CalendarValue>(TODAY);
  return (
    <div className="space-y-2">
      <Calendar
        aria-label="Publish date"
        locale={locale}
        value={value}
        onValueChange={setValue}
        className="rounded-lg border"
      />
      <p className="text-xs text-muted-foreground">Selected: {describe(value)}</p>
    </div>
  );
}

function Multiple() {
  const { locale } = usePreviewEnv();
  return (
    <Calendar
      aria-label="Print days"
      mode="multiple"
      locale={locale}
      defaultValue={[day(2), day(9), day(16)]}
      className="rounded-lg border"
    />
  );
}

function Range() {
  const { locale } = usePreviewEnv();
  const [value, setValue] = useState<CalendarValue>([day(8), day(13)]);
  return (
    <div className="space-y-2">
      <Calendar
        aria-label="Campaign dates"
        mode="range"
        months={2}
        locale={locale}
        value={value}
        onValueChange={setValue}
        className="rounded-lg border"
      />
      <p className="text-xs text-muted-foreground">Selected: {describe(value)}</p>
    </div>
  );
}

function Limits() {
  const { locale } = usePreviewEnv();
  return (
    <div className="flex flex-wrap items-start gap-6">
      <figure className="space-y-2">
        <Calendar
          aria-label="Date within two weeks"
          locale={locale}
          min={day(4)}
          max={day(18)}
          defaultValue={day(10)}
          className="rounded-lg border"
        />
        <figcaption className="text-xs text-muted-foreground">`min` and `max`</figcaption>
      </figure>
      <figure className="space-y-2">
        <Calendar
          aria-label="Working day"
          locale={locale}
          unavailable={[{ weekday: [0, 6] }, day(9), day(10)]}
          className="rounded-lg border"
        />
        <figcaption className="text-xs text-muted-foreground">Weekends and two more days `unavailable`</figcaption>
      </figure>
    </div>
  );
}

function States() {
  const { locale } = usePreviewEnv();
  return (
    <div className="flex flex-wrap items-start gap-6">
      <figure className="space-y-2">
        <Calendar aria-label="Disabled" locale={locale} disabled defaultValue={day(6)} className="rounded-lg border" />
        <figcaption className="text-xs text-muted-foreground">`disabled`</figcaption>
      </figure>
      <figure className="space-y-2">
        <Calendar aria-label="Read-only" locale={locale} readOnly defaultValue={day(6)} className="rounded-lg border" />
        <figcaption className="text-xs text-muted-foreground">`readOnly`</figcaption>
      </figure>
      <figure className="space-y-2">
        <Calendar aria-label="Empty" locale={locale} deselectable className="rounded-lg border" />
        <figcaption className="text-xs text-muted-foreground">Empty, `deselectable`</figcaption>
      </figure>
    </div>
  );
}

function LayoutOptions() {
  const { locale } = usePreviewEnv();
  return (
    <div className="flex flex-wrap items-start gap-6">
      <figure className="space-y-2">
        <Calendar
          aria-label="Fixed weeks, no outside days"
          locale={locale}
          fixedWeeks
          showOutsideDays={false}
          className="rounded-lg border"
        />
        <figcaption className="text-xs text-muted-foreground">`fixedWeeks`, `showOutsideDays={'{false}'}`</figcaption>
      </figure>
      <figure className="space-y-2">
        <Calendar
          aria-label="Week starts on Saturday"
          locale={locale}
          weekStartsOn={6}
          weekdayFormat="narrow"
          monthFormat="short"
          className="rounded-lg border"
        />
        <figcaption className="text-xs text-muted-foreground">
          `weekStartsOn={'{6}'}`, narrow weekdays, short month
        </figcaption>
      </figure>
    </div>
  );
}

function MonthYearSelect() {
  const { locale } = usePreviewEnv();
  return (
    <div className="flex flex-wrap items-start gap-6">
      <Calendar
        aria-label="Birthday"
        locale={locale}
        showMonthYearSelect
        defaultMonth="1990-06"
        min="1920-01-01"
        max={day(0)}
        className="rounded-lg border"
      />
      <Calendar aria-label="Two months" locale={locale} mode="range" months={2} showMonthYearSelect className="rounded-lg border" />
    </div>
  );
}

function WeekNumbers() {
  const { locale } = usePreviewEnv();
  return (
    <div className="flex flex-wrap items-start gap-6">
      <figure className="space-y-2">
        <Calendar aria-label="ISO weeks" locale={locale} weekStartsOn={1} showWeekNumbers className="rounded-lg border" />
        <figcaption className="text-xs text-muted-foreground">Weeks from Monday: ISO numbers</figcaption>
      </figure>
      <figure className="space-y-2">
        <Calendar aria-label="Weeks from January 1" locale={locale} weekStartsOn={0} showWeekNumbers className="rounded-lg border" />
        <figcaption className="text-xs text-muted-foreground">Weeks from Sunday: January 1 is in week 1</figcaption>
      </figure>
    </div>
  );
}

const EVENT_DAYS = new Set([day(3), day(4), day(12), day(20), day(21), day(22)]);

function MarkedDays() {
  const { locale } = usePreviewEnv();
  return (
    <Calendar
      aria-label="Editorial calendar"
      locale={locale}
      className="rounded-lg border"
      dayClassName={(state) =>
        EVENT_DAYS.has(state.date)
          ? 'after:absolute after:bottom-1 after:start-1/2 after:size-1 after:-translate-x-1/2 after:rounded-full after:bg-primary data-[selected]:after:bg-primary-foreground'
          : undefined
      }
    />
  );
}

function CustomHeading() {
  const { locale, dateLocale } = usePreviewEnv();
  const [month, setMonth] = useState(toISOMonth(NOW));
  return (
    <div className="space-y-2">
      <Calendar
        aria-label="Archive month"
        locale={locale}
        month={month}
        onMonthChange={setMonth}
        className="rounded-lg border"
      >
        <CalendarMonths
          hideWeekdays
          heading={
            <span className="text-sm font-semibold uppercase tracking-wide">
              {format(fromISODate(`${month}-01`), 'LLL yyyy', { locale: dateLocale })}
            </span>
          }
        />
      </Calendar>
      <Button size="sm" variant="outline" onClick={() => setMonth(toISOMonth(NOW))}>
        Back to this month
      </Button>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Calendar',
  description:
    'Month grids for picking one date, several, or a range. Values are ISO dates; the language comes from the `locale` prop.',
  covers: ['Calendar', 'CalendarMonths'],
  stories: [
    { name: 'Single', description: 'Controlled; today is marked.', render: Single },
    { name: 'Multiple', render: Multiple },
    { name: 'Range', description: 'Two months side by side.', render: Range },
    { name: 'Limits', render: Limits },
    { name: 'States', render: States },
    { name: 'Layout options', render: LayoutOptions },
    { name: 'Marked days', description: '`dayClassName` adds a dot to days that hold events.', render: MarkedDays },
    {
      name: 'Custom heading',
      description:
        '`CalendarMonths` composed by hand: a heading replaced through `heading`, the weekday row hidden, and the month controlled.',
      render: CustomHeading,
    },
    {
      name: 'Month and year selects',
      description: '`showMonthYearSelect` jumps straight to a date. The years run from `min` to `max`.',
      render: MonthYearSelect,
    },
    { name: 'Week numbers', description: '`showWeekNumbers` counts the way the week start does.', render: WeekNumbers },
  ],
});
