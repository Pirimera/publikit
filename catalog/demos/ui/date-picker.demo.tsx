import { useState } from 'react';
import { addDays, endOfMonth, format, startOfMonth, subDays } from 'date-fns';
import { CalendarClock, CalendarRange } from 'lucide-react';
import { Button, DatePicker, Field, FieldError, FieldLabel, type DatePickerGranularity, type DatePickerPresetOption, type DateRange } from '@publikit/ui';
import { defineDemo, usePreviewEnv } from '../../kit';

const GRANULARITIES: DatePickerGranularity[] = ['day', 'week', 'month', 'year'];

const START = new Date(2026, 4, 14);
const RANGE: DateRange = { from: new Date(2026, 4, 11), to: new Date(2026, 4, 22) };

function Single() {
  const { dateLocale } = usePreviewEnv();
  const [value, setValue] = useState<Date | undefined>();
  return (
    <div className="space-y-2">
      <DatePicker value={value} onChange={setValue} locale={dateLocale} />
      <p className="text-sm text-muted-foreground">Value: {value ? format(value, 'yyyy-MM-dd') : 'none'}</p>
    </div>
  );
}

function Range() {
  const { dateLocale } = usePreviewEnv();
  const [value, setValue] = useState<DateRange | undefined>(RANGE);
  return <DatePicker mode="range" value={value} onChange={setValue} locale={dateLocale} />;
}

function Variants() {
  const { dateLocale } = usePreviewEnv();
  const [value, setValue] = useState<Date | undefined>(START);
  const [empty, setEmpty] = useState<Date | undefined>();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <DatePicker value={value} onChange={setValue} locale={dateLocale} variant="default" />
      <DatePicker value={value} onChange={setValue} locale={dateLocale} variant="pill" />
      <DatePicker value={empty} onChange={setEmpty} locale={dateLocale} variant="pill" />
    </div>
  );
}

function States() {
  const { dateLocale } = usePreviewEnv();
  const [value, setValue] = useState<Date | undefined>(START);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <DatePicker value={START} onChange={() => undefined} locale={dateLocale} disabled />
      <DatePicker value={value} onChange={setValue} locale={dateLocale} showIcon={false} />
      <DatePicker
        value={value}
        onChange={setValue}
        locale={dateLocale}
        min={new Date(2026, 4, 4)}
        max={new Date(2026, 4, 29)}
        labels={{ placeholder: 'May 4 – 29 only' }}
      />
      <DatePicker value={value} onChange={setValue} locale={dateLocale} className="w-28" />
    </div>
  );
}

function SingleGranularity() {
  const { dateLocale } = usePreviewEnv();
  const [value, setValue] = useState<Date | undefined>(START);
  return (
    <div className="grid max-w-xl grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 text-sm">
      {GRANULARITIES.map((granularity) => (
        <div key={granularity} className="contents">
          <span className="text-muted-foreground">{granularity}</span>
          <div>
            <DatePicker
              value={value}
              onChange={setValue}
              locale={dateLocale}
              granularity={granularity}
              yearRange={{ from: 2020, to: 2031 }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function RangeGranularity() {
  const { dateLocale } = usePreviewEnv();
  const [value, setValue] = useState<DateRange | undefined>(RANGE);
  return (
    <div className="grid max-w-xl grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 text-sm">
      {GRANULARITIES.map((granularity) => (
        <div key={granularity} className="contents">
          <span className="text-muted-foreground">{granularity}</span>
          <div>
            <DatePicker
              mode="range"
              value={value}
              onChange={setValue}
              locale={dateLocale}
              granularity={granularity}
              yearRange={{ from: 2020, to: 2031 }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function Navigation() {
  const { dateLocale } = usePreviewEnv();
  const [day, setDay] = useState<Date | undefined>(START);
  const [week, setWeek] = useState<DateRange | undefined>(RANGE);
  const [month, setMonth] = useState<Date | undefined>(START);
  const [viewport, setViewport] = useState<DateRange | undefined>(RANGE);
  return (
    <div className="flex flex-wrap items-center gap-6">
      <DatePicker value={day} onChange={setDay} locale={dateLocale} showNavigation showToday />
      <DatePicker mode="range" value={week} onChange={setWeek} locale={dateLocale} granularity="week" showNavigation variant="pill" />
      <DatePicker value={month} onChange={setMonth} locale={dateLocale} granularity="month" showNavigation disabled />
      <DatePicker
        mode="range"
        value={viewport}
        onChange={setViewport}
        locale={dateLocale}
        showNavigation
        showToday
        navigationUnit="week"
        showIcon={false}
        labels={{ today: 'Today', previous: 'Previous week', next: 'Next week' }}
      />
    </div>
  );
}

function CalendarOptions() {
  const { dateLocale } = usePreviewEnv();
  const [value, setValue] = useState<DateRange | undefined>(RANGE);
  const [single, setSingle] = useState<Date | undefined>(START);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <DatePicker mode="range" value={value} onChange={setValue} locale={dateLocale} numberOfMonths={1} closeOnSelect={false} />
      <DatePicker value={single} onChange={setSingle} locale={dateLocale} weekStartsOn={0} align="end" />
    </div>
  );
}

function MonthYearSelect() {
  const { dateLocale } = usePreviewEnv();
  const [birthday, setBirthday] = useState<Date | undefined>(new Date(1990, 5, 15));
  const [range, setRange] = useState<DateRange | undefined>(RANGE);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <DatePicker
        aria-label="Birthday"
        value={birthday}
        onChange={setBirthday}
        locale={dateLocale}
        showMonthYearSelect
        min={new Date(1920, 0, 1)}
        max={START}
      />
      <DatePicker aria-label="Period" mode="range" value={range} onChange={setRange} locale={dateLocale} showMonthYearSelect />
    </div>
  );
}

function InAForm() {
  const { dateLocale } = usePreviewEnv();
  const [value, setValue] = useState<Date | undefined>();
  const [submitted, setSubmitted] = useState<string>();
  return (
    <form
      className="max-w-sm space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(String(new FormData(event.currentTarget).get('due')));
      }}
    >
      <Field name="due">
        <FieldLabel>Due date</FieldLabel>
        <DatePicker
          value={value}
          onChange={setValue}
          locale={dateLocale}
          required
          clearable
          unavailable={{ weekday: [0, 6] }}
        />
        <FieldError match="valueMissing">Choose a due date.</FieldError>
      </Field>
      <Button type="submit" size="sm">Save</Button>
      <p className="text-sm text-muted-foreground">Submitted: {submitted ?? 'nothing yet'}</p>
    </form>
  );
}

function ReadOnly() {
  const { dateLocale } = usePreviewEnv();
  return <DatePicker value={START} onChange={() => undefined} locale={dateLocale} readOnly showNavigation clearable />;
}

function WeekNumbers() {
  const { dateLocale } = usePreviewEnv();
  const [value, setValue] = useState<Date | undefined>(START);
  return <DatePicker value={value} onChange={setValue} locale={dateLocale} weekStartsOn={1} showWeekNumbers />;
}

const TODAY = new Date();

const RANGE_PRESETS: DatePickerPresetOption<DateRange>[] = [
  { label: 'Today', value: () => ({ from: new Date(), to: new Date() }) },
  { label: 'Last 7 days', value: () => ({ from: subDays(new Date(), 6), to: new Date() }) },
  { label: 'Last 30 days', value: () => ({ from: subDays(new Date(), 29), to: new Date() }) },
  { label: 'This month', value: () => ({ from: startOfMonth(new Date()), to: endOfMonth(new Date()) }) },
];

const DATE_PRESETS: DatePickerPresetOption<Date>[] = [
  { label: 'Tomorrow', value: () => addDays(new Date(), 1) },
  { label: 'In a week', value: () => addDays(new Date(), 7) },
];

function Presets() {
  const { dateLocale } = usePreviewEnv();
  const [range, setRange] = useState<DateRange | undefined>();
  const [value, setValue] = useState<Date | undefined>();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <DatePicker
        aria-label="Report period"
        mode="range"
        value={range}
        onChange={setRange}
        locale={dateLocale}
        max={TODAY}
        presets={RANGE_PRESETS}
      />
      <DatePicker aria-label="Reminder" value={value} onChange={setValue} locale={dateLocale} presets={DATE_PRESETS} />
    </div>
  );
}

function Typed() {
  const { dateLocale } = usePreviewEnv();
  const [value, setValue] = useState<Date | undefined>();
  const [range, setRange] = useState<DateRange | undefined>(RANGE);
  return (
    <form className="max-w-sm space-y-4" onSubmit={(event) => event.preventDefault()}>
      <Field name="delivery">
        <FieldLabel>Delivery</FieldLabel>
        <DatePicker allowInput required clearable value={value} onChange={setValue} locale={dateLocale} />
        <FieldError match="valueMissing">Type or choose a date.</FieldError>
        <FieldError match="customError">That is not a date.</FieldError>
      </Field>
      <Field name="stay">
        <FieldLabel>Stay</FieldLabel>
        <DatePicker mode="range" allowInput value={range} onChange={setRange} locale={dateLocale} />
      </Field>
      <Button type="submit" size="sm">Save</Button>
    </form>
  );
}

function Time() {
  const { dateLocale } = usePreviewEnv();
  const [value, setValue] = useState<Date | undefined>(new Date(2026, 4, 14, 14, 30));
  return (
    <div className="space-y-2">
      <DatePicker value={value} onChange={setValue} locale={dateLocale} showTime clearable />
      <p className="text-sm text-muted-foreground">Value: {value ? format(value, "yyyy-MM-dd'T'HH:mm") : 'none'}</p>
    </div>
  );
}

function MultipleDays() {
  const { dateLocale } = usePreviewEnv();
  const [value, setValue] = useState<Date[]>([START, addDays(START, 5)]);
  return (
    <div className="space-y-2">
      <DatePicker mode="multiple" value={value} onChange={setValue} locale={dateLocale} clearable />
      <p className="text-sm text-muted-foreground">
        Value: {value.map((date) => format(date, 'yyyy-MM-dd')).join(', ') || 'none'}
      </p>
    </div>
  );
}

function CustomTrigger() {
  const { dateLocale } = usePreviewEnv();
  const [value, setValue] = useState<Date | undefined>(START);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <DatePicker value={value} onChange={setValue} locale={dateLocale}>
        <Button variant="secondary">
          <CalendarClock />
          {value ? format(value, 'EEEE, d MMMM', { locale: dateLocale }) : 'Schedule'}
        </Button>
      </DatePicker>
      <DatePicker
        value={value}
        onChange={setValue}
        locale={dateLocale}
        formatValue={(date, locale) => format(date, 'dd.MM.yyyy', { locale })}
      />
    </div>
  );
}

function Customized() {
  const { dateLocale } = usePreviewEnv();
  const [value, setValue] = useState<DateRange | undefined>();
  return (
    <DatePicker
      mode="range"
      value={value}
      onChange={setValue}
      locale={dateLocale}
      showNavigation
      labels={{ placeholder: 'Reporting period', previous: 'Previous period', next: 'Next period' }}
      slots={{ icon: CalendarRange }}
      classNames={{
        root: 'rounded-lg bg-muted/40 p-1',
        trigger: 'w-64',
        triggerEmpty: 'border-dashed',
        triggerSelected: 'border-primary',
        icon: 'text-primary opacity-100',
        value: 'font-medium',
        calendar: 'p-4',
        navButton: 'rounded-md',
      }}
    />
  );
}

function Controlled() {
  const { dateLocale } = usePreviewEnv();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState<Date | undefined>(START);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <DatePicker value={value} onChange={setValue} locale={dateLocale} open={open} onOpenChange={setOpen} />
      <Button variant="outline" onClick={() => setOpen(true)}>
        Open from outside
      </Button>
      <Button variant="ghost" onClick={() => setValue(undefined)}>
        Clear
      </Button>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Date Picker',
  description:
    'A popover date picker for one date or a range, with optional period granularity and previous/next navigation. The locale follows the toolbar.',
  covers: ['DatePicker'],
  stories: [
    { name: 'Single', render: Single },
    { name: 'Range', render: Range },
    { name: 'Variants', description: '`default`, and `pill` both selected and empty.', render: Variants },
    {
      name: 'States',
      description: 'Disabled, without the icon, limited by `min` / `max`, and a narrow trigger that truncates.',
      render: States,
    },
    {
      name: 'Granularity, single',
      description: 'Week snaps to the start of the week; month and year use a grid instead of the calendar.',
      render: SingleGranularity,
    },
    { name: 'Granularity, range', description: 'Picks snap to whole periods.', render: RangeGranularity },
    {
      name: 'Navigation',
      description:
        'Previous and next shift by one period; `showToday` jumps to today; `navigationUnit="week"` steps a free range by a week without snapping picks.',
      render: Navigation,
    },
    {
      name: 'Calendar options',
      description: 'A one-month range picker that stays open, and a Sunday week start aligned to the end.',
      render: CalendarOptions,
    },
    { name: 'Custom trigger and format', render: CustomTrigger },
    { name: 'Labels, slots and classNames', render: Customized },
    { name: 'Controlled open state', render: Controlled },
    {
      name: 'Month and year selects',
      description: '`showMonthYearSelect` jumps straight to a date, such as a birthday. The years run from `min` to `max`.',
      render: MonthYearSelect,
    },
    {
      name: 'In a form',
      description: 'Submits an ISO date. `required` blocks an empty form, `clearable` adds the clear button and `unavailable` rules out weekends.',
      render: InAForm,
    },
    { name: 'Read-only', description: 'The calendar opens, and the value stays.', render: ReadOnly },
    { name: 'Week numbers', description: '`showWeekNumbers` puts them before each week.', render: WeekNumbers },
    {
      name: 'Presets',
      description: 'Ready-made dates and ranges beside the calendar. `max` is today, so This month ends today.',
      render: Presets,
    },
    {
      name: 'Typed dates',
      description: '`allowInput` takes the date in the short form of the language. The button still opens the calendar.',
      render: Typed,
    },
    { name: 'Date and time', description: '`showTime` adds a time below the calendar.', render: Time },
    { name: 'Multiple days', description: '`mode="multiple"`. Press a chosen day again to take it out.', render: MultipleDays },  ],
});
