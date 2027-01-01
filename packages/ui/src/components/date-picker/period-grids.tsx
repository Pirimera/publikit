import { useState } from 'react';
import { addMonths, addYears, format, getMonth, getYear, type Locale } from 'date-fns';
import { Button } from '../../parts/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../parts/select';
import { clampDate, isPeriodWithinBounds, type DateBounds } from './date-granularity';
import { today } from './date-steps';

interface PeriodGridProps {
  value: Date | undefined;
  years: number[];
  locale?: Locale;
  bounds: DateBounds;
  readOnly: boolean;
  yearLabel: string;
  onPick: (date: Date) => void;
}

export function MonthGrid({ value, years, locale, bounds, readOnly, yearLabel, onPick }: PeriodGridProps) {
  const base = value ?? today();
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

export function YearGrid({ value, years, bounds, readOnly, onPick }: PeriodGridProps) {
  const base = value ?? today();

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
