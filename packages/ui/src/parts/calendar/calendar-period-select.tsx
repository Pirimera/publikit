import { useContext } from 'react';
import { CalendarMonthSelect, CalendarYearSelect, type ISOMonth } from '@ui-sdk/react/calendar';
import { CalendarNavigationContext } from '../../internal/calendar-navigation';
import { Field } from '../field';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../select';

/** The month `picked` leads to, or the nearest one that holds a day inside the bounds. */
function targetMonth(shown: ISOMonth, kind: 'month' | 'year', picked: string, min?: string, max?: string): ISOMonth {
  const [year, month] = shown.split('-');
  const target = kind === 'month' ? `${year}-${picked.padStart(2, '0')}` : `${picked.padStart(4, '0')}-${month}`;
  if (min && target < min.slice(0, 7)) return min.slice(0, 7);
  if (max && target > max.slice(0, 7)) return max.slice(0, 7);
  return target;
}

/** A `Select` of the calendar's months or years. UI SDK supplies the options, named in its locale. */
export function CalendarPeriodSelect({ kind, label }: { kind: 'month' | 'year'; label: string }) {
  const navigation = useContext(CalendarNavigationContext);
  if (!navigation) throw new Error('The month and year selects must be inside <Calendar> or <DatePicker>.');
  const { controller, min, max } = navigation;
  const Period = kind === 'month' ? CalendarMonthSelect : CalendarYearSelect;
  return (
    <Period
      render={(_props, { value, options, disabled }) => {
        const items = options.map((option) => ({ ...option, value: String(option.value) }));
        return (
          // A field of its own, so that one around the calendar doesn't submit it under its name.
          <Field className={kind === 'month' ? 'min-w-0' : 'shrink-0'}>
            <Select
              items={items}
              value={String(value)}
              disabled={disabled}
              onValueChange={(picked) => {
                if (picked) {
                  controller.setMonth(targetMonth(controller.getMonth(), kind, picked, min, max), { reason: 'select-change' });
                }
              }}
            >
              <SelectTrigger aria-label={label} className="h-7 w-auto min-w-0 gap-0.5 bg-transparent px-1.5 py-0 font-medium">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-[min(18rem,var(--available-height))] min-w-[var(--anchor-width)]">
                {items.map((item) => (
                  <SelectItem key={item.value} value={item.value} disabled={item.disabled}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        );
      }}
    />
  );
}