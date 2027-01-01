import { act, render, screen, cleanup, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { enGB, tr } from 'date-fns/locale';
import { useState } from 'react';
import { describe, expect, it, vi, afterEach } from 'bun:test';
import { UiLabelsProvider } from '../../labels/ui-labels';
import { Field, FieldError, FieldLabel } from '../../parts/field';
import { DatePicker } from './date-picker';
import type { DatePickerSingleProps, DateRange } from './date-picker-types';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function dayCell(day: number): HTMLElement {
  const cell = screen
    .getAllByRole('gridcell')
    .find((node) => node.textContent === String(day) && !node.hasAttribute('data-outside'));
  if (!cell) throw new Error(`No in-month cell for day ${day}`);
  return cell;
}

async function openPicker(name: string | RegExp) {
  await userEvent.click(screen.getByRole('button', { name }));
  await act(settle);
}

describe('DatePicker', () => {
  it('names the trigger from host labels and returns a local Date', async () => {
    const onChange = vi.fn();
    render(
      <UiLabelsProvider labels={{ chooseDate: 'Tarih seçin' }}>
        <DatePicker value={new Date(2026, 9, 1)} onChange={onChange} locale={tr} />
      </UiLabelsProvider>,
    );
    await openPicker(/^Tarih seçin, /);
    await userEvent.click(dayCell(15));
    expect(onChange).toHaveBeenCalledWith(new Date(2026, 9, 15));
  });

  it('blocks days before min', async () => {
    const onChange = vi.fn();
    render(<DatePicker value={new Date(2026, 9, 20)} min={new Date(2026, 9, 10)} onChange={onChange} />);
    await openPicker(/^Choose date, /);
    expect(dayCell(9)).toHaveAttribute('data-disabled');
    expect(dayCell(10)).not.toHaveAttribute('data-disabled');
    await userEvent.click(dayCell(9));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps a custom trigger element and its content', () => {
    render(
      <DatePicker value={undefined} onChange={vi.fn()}>
        <button type="button" data-testid="custom">
          Pick it
        </button>
      </DatePicker>,
    );
    const trigger = screen.getByTestId('custom');
    expect(trigger).toHaveTextContent('Pick it');
    expect(trigger).toHaveAccessibleName('Pick it');
  });

  it('keeps the label of an icon-only custom trigger', () => {
    render(
      <DatePicker value={undefined} onChange={vi.fn()}>
        <button type="button" aria-label="Schedule" />
      </DatePicker>,
    );
    expect(screen.getByRole('button')).toHaveAccessibleName('Schedule');
  });

  it('selects a range as from/to Dates', async () => {
    const onChange = vi.fn();
    render(
      <DatePicker
        mode="range"
        value={{ from: new Date(2026, 9, 1), to: new Date(2026, 9, 2) }}
        numberOfMonths={1}
        onChange={onChange}
      />,
    );
    await openPicker(/^Choose dates, /);
    await userEvent.click(dayCell(5));
    await userEvent.click(dayCell(8));
    expect(onChange).toHaveBeenLastCalledWith({ from: new Date(2026, 9, 5), to: new Date(2026, 9, 8) });
  });
});

describe('DatePicker navigation', () => {
  it('shifts a single date by the granularity period', () => {
    const onChange = vi.fn();
    render(
      <DatePicker
        value={new Date(2026, 0, 15)}
        onChange={onChange}
        granularity="month"
        showNavigation
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onChange).toHaveBeenCalledWith(new Date(2026, 1, 15));
  });

  it('starts at today, at midnight as the calendar does', () => {
    const onChange = vi.fn();
    render(<DatePicker showTime showNavigation onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onChange).toHaveBeenCalledWith(new Date(new Date().setHours(0, 0, 0, 0)));
  });

  it('formats the trigger per granularity', () => {
    render(<DatePicker value={new Date(2026, 4, 1)} onChange={vi.fn()} granularity="year" />);
    expect(screen.getByText('2026')).toBeInTheDocument();
  });
});

const WEEKEND = { weekday: [0, 6] };

async function choose(select: string, option: string) {
  await userEvent.click(screen.getByRole('combobox', { name: select }));
  await act(settle);
  await userEvent.click(screen.getByRole('option', { name: option }));
  await act(settle);
}
describe('DatePicker month and year selects', () => {
  it('reaches a birthday with the selects, then returns the day', async () => {
    const onChange = vi.fn();
    render(
      <DatePicker
        value={undefined}
        onChange={onChange}
        showMonthYearSelect
        min={new Date(1920, 0, 1)}
        max={new Date(2026, 9, 16)}
        labels={{ month: 'Birth month', year: 'Birth year' }}
      />,
    );
    await openPicker(/^Choose date, /);
    await choose('Birth year', '1990');
    await choose('Birth month', 'June');
    expect(screen.getByRole('dialog', { name: 'Choose date' })).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.click(dayCell(15));
    expect(onChange).toHaveBeenCalledWith(new Date(1990, 5, 15));
  });

  it('offers the years of yearRange, and none without the prop', async () => {
    const picker = (on: boolean) => (
      <DatePicker value={new Date(2026, 9, 1)} onChange={vi.fn()} showMonthYearSelect={on} yearRange={{ from: 2025, to: 2027 }} />
    );
    const view = render(picker(true));
    await openPicker(/^Choose date, /);
    await userEvent.click(screen.getByRole('combobox', { name: 'Year' }));
    await act(settle);
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['2025', '2026', '2027']);
    await userEvent.click(screen.getByRole('option', { name: '2026' }));
    await act(settle);
    view.rerender(picker(false));
    await act(settle);
    expect(screen.queryByRole('combobox')).toBeNull();
  });
});

describe('DatePicker period ranges', () => {
  it('picks whole months after a jump with the selects', async () => {
    const onChange = vi.fn<(range: DateRange | undefined) => void>();
    render(<DatePicker mode="range" granularity="month" value={{ from: new Date(2026, 9, 1), to: new Date(2026, 9, 31) }}
      yearRange={{ from: 2024, to: 2027 }} onChange={onChange} />);
    await openPicker(/^Choose dates, /);
    await choose('Year', '2024');
    await choose('Month', 'February');
    await userEvent.click(dayCell(5));
    await userEvent.click(dayCell(8));
    expect(onChange.mock.lastCall?.[0]?.from).toEqual(new Date(2024, 1, 1));
    expect(onChange.mock.lastCall?.[0]?.to?.getDate()).toBe(29);
  });
});

describe('DatePicker in a form', () => {
  const entries = () => [...new FormData(screen.getByRole<HTMLFormElement>('form')).entries()];

  it('submits ISO dates under its names', async () => {
    const range = { from: new Date(2026, 9, 5), to: new Date(2026, 9, 8) };
    render(
      <form aria-label="Trip">
        <DatePicker name="due" value={new Date(2026, 9, 1)} onChange={vi.fn()} />
        <DatePicker mode="range" name="stay" value={range} onChange={vi.fn()} />
        <DatePicker mode="range" startName="from" endName="to" value={range} onChange={vi.fn()} />
      </form>,
    );
    await act(settle);
    expect(entries()).toEqual([
      ['due', '2026-10-01'],
      ['stay', '2026-10-05'],
      ['stay', '2026-10-08'],
      ['from', '2026-10-05'],
      ['to', '2026-10-08'],
    ]);
  });

  it('blocks an empty required submission, shows the field error and clears it once filled', async () => {
    function Host() {
      const [value, setValue] = useState<Date | undefined>();
      return (
        <form aria-label="Invoice">
          <Field>
            <FieldLabel>Due</FieldLabel>
            <DatePicker required value={value} onChange={setValue} min={new Date(2026, 9, 1)} max={new Date(2026, 9, 31)} />
            <FieldError match="valueMissing">Choose a due date.</FieldError>
          </Field>
        </form>
      );
    }
    render(<Host />);
    await act(settle);
    const form = screen.getByRole<HTMLFormElement>('form');
    act(() => { expect(form.reportValidity()).toBe(false); });
    await act(settle);
    expect(screen.getByText('Choose a due date.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Due/ })).toHaveFocus();
    await openPicker(/^Due/);
    await userEvent.click(dayCell(15));
    await act(settle);
    expect(form.checkValidity()).toBe(true);
    expect(screen.queryByText('Choose a due date.')).toBeNull();
    expect(entries()).toEqual([]);
  });

  it('focuses the trigger from its field label without opening the calendar', async () => {
    render(
      <Field>
        <FieldLabel>Due</FieldLabel>
        <DatePicker clearable required onChange={vi.fn()} />
      </Field>,
    );
    await act(settle);
    await userEvent.click(screen.getByText('Due'));
    await act(settle);
    const trigger = screen.getByRole('button', { name: /^Due/ });
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('does not hold up the form while disabled or read-only', () => {
    render(
      <form aria-label="Locked">
        <DatePicker required disabled onChange={vi.fn()} />
        <DatePicker required readOnly onChange={vi.fn()} />
      </form>,
    );
    expect(screen.getByRole<HTMLFormElement>('form').checkValidity()).toBe(true);
  });
});

describe('DatePicker clear button', () => {
  it('empties the value and returns the focus to the trigger', async () => {
    const onChange = vi.fn();
    function Host() {
      const [value, setValue] = useState<Date | undefined>(new Date(2026, 9, 1));
      return <DatePicker clearable value={value} onChange={(next) => { onChange(next); setValue(next); }} />;
    }
    render(<Host />);
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
    await act(settle);
    expect(onChange.mock.calls).toEqual([[undefined]]);
    expect(screen.getByRole('button', { name: /^Choose date/ })).toHaveFocus();
    expect(screen.getByLabelText('Clear')).toHaveAttribute('data-empty');
  });

  it('empties a range, and is off by default', async () => {
    const onChange = vi.fn<(range: DateRange | undefined) => void>();
    const range = { from: new Date(2026, 9, 5), to: new Date(2026, 9, 8) };
    const view = render(<DatePicker mode="range" value={range} onChange={onChange} />);
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
    view.rerender(<DatePicker mode="range" clearable labels={{ clear: 'Temizle' }} value={range} onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Temizle' }));
    expect(onChange.mock.calls).toEqual([[undefined]]);
  });
});

describe('DatePicker read-only', () => {
  const readOnly = (props: Partial<DatePickerSingleProps>) => {
    const onChange = vi.fn();
    render(<DatePicker readOnly value={new Date(2026, 9, 14)} onChange={onChange} {...props} />);
    return onChange;
  };

  it('opens the calendar but changes nothing', async () => {
    const onChange = readOnly({ showNavigation: true, showToday: true, clearable: true });
    for (const name of ['Previous', 'Next', 'Today']) expect(screen.getByRole('button', { name })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
    await openPicker(/^Choose date, /);
    await userEvent.click(dayCell(15));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('blocks the month grid', async () => {
    readOnly({ granularity: 'month' });
    await openPicker(/^Choose date, /);
    expect(screen.getByRole('button', { name: 'Mar' })).toBeDisabled();
  });
});

describe('DatePicker unavailable days', () => {
  it('blocks them in the calendar', async () => {
    const onChange = vi.fn();
    render(<DatePicker value={new Date(2026, 9, 14)} unavailable={[WEEKEND, '2026-10-29']} onChange={onChange} />);
    await openPicker(/^Choose date, /);
    await userEvent.click(dayCell(17));
    await userEvent.click(dayCell(29));
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.click(dayCell(16));
    expect(onChange).toHaveBeenCalledWith(new Date(2026, 9, 16));
  });

  it('skips them with Previous and Next, and stops at max', () => {
    const onChange = vi.fn();
    const friday = new Date(2026, 9, 16);
    const view = render(<DatePicker showNavigation value={friday} unavailable={WEEKEND} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onChange).toHaveBeenLastCalledWith(new Date(2026, 9, 19));
    view.rerender(<DatePicker showNavigation value={new Date(2026, 9, 19)} unavailable={WEEKEND} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
    expect(onChange).toHaveBeenLastCalledWith(friday);
    view.rerender(<DatePicker showNavigation value={friday} max={new Date(2026, 9, 18)} unavailable={WEEKEND} onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('never moves a range or Today onto one', () => {
    const onChange = vi.fn<(range: DateRange | undefined) => void>();
    const week = { from: new Date(2026, 9, 12), to: new Date(2026, 9, 16) };
    const view = render(<DatePicker mode="range" showNavigation value={week} unavailable={WEEKEND} onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
    view.rerender(<DatePicker mode="range" showNavigation navigationUnit="week" value={week} unavailable={WEEKEND} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onChange.mock.lastCall?.[0]).toEqual({ from: new Date(2026, 9, 19), to: new Date(2026, 9, 23) });
    view.rerender(<DatePicker showToday unavailable={() => true} onChange={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Today' })).toBeDisabled();
  });

  it('still steps whole weeks that hold some', () => {
    const onChange = vi.fn<(range: DateRange | undefined) => void>();
    const week = { from: new Date(2026, 9, 12), to: new Date(2026, 9, 18) };
    render(<DatePicker mode="range" granularity="week" weekStartsOn={1} showNavigation value={week} unavailable={WEEKEND} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onChange.mock.lastCall?.[0]?.from).toEqual(new Date(2026, 9, 19));
  });
});

describe('DatePicker week numbers', () => {
  it('numbers the weeks of the day calendar', async () => {
    render(<DatePicker showWeekNumbers weekStartsOn={1} value={new Date(2026, 9, 14)} onChange={vi.fn()} />);
    await openPicker(/^Choose date, /);
    expect(screen.getByRole('rowheader', { name: 'Week 42' })).toHaveTextContent('42');
  });
});

describe('DatePicker presets', () => {
  it('picks a ready-made date, closes, and reads functions when it opens', async () => {
    const onChange = vi.fn();
    const relative = vi.fn(() => new Date(2026, 9, 20));
    render(
      <DatePicker
        value={new Date(2026, 9, 14)}
        onChange={onChange}
        presets={[
          { label: 'Launch', value: new Date(2026, 9, 14) },
          { label: 'Review', value: relative },
        ]}
      />,
    );
    expect(relative).not.toHaveBeenCalled();
    await openPicker(/^Choose date, /);
    const list = within(screen.getByRole('group', { name: 'Presets' }));
    expect(list.getByRole('button', { name: 'Launch' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(list.getByRole('button', { name: 'Review' }));
    await act(settle);
    expect(onChange).toHaveBeenCalledWith(new Date(2026, 9, 20));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('cuts a range at max and disables one that holds an unavailable day', async () => {
    const onChange = vi.fn<(range: DateRange | undefined) => void>();
    render(
      <DatePicker
        mode="range"
        onChange={onChange}
        max={new Date(2026, 9, 16)}
        unavailable="2026-09-10"
        presets={[
          { label: 'October', value: { from: new Date(2026, 9, 1), to: new Date(2026, 9, 31) } },
          { label: 'September', value: { from: new Date(2026, 8, 1), to: new Date(2026, 8, 30) } },
          { label: 'November', value: { from: new Date(2026, 10, 1), to: new Date(2026, 10, 30) } },
        ]}
      />,
    );
    await openPicker(/^Choose dates, /);
    expect(screen.getByRole('button', { name: 'September' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'November' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'October' }));
    expect(onChange.mock.lastCall?.[0]).toEqual({ from: new Date(2026, 9, 1), to: new Date(2026, 9, 16) });
  });

  it('marks the preset of the chosen week', async () => {
    render(
      <DatePicker
        granularity="week"
        weekStartsOn={1}
        value={new Date(2026, 9, 12)}
        onChange={vi.fn()}
        presets={[{ label: 'Launch week', value: new Date(2026, 9, 14) }]}
      />,
    );
    await openPicker(/^Choose date, /);
    expect(screen.getByRole('button', { name: 'Launch week' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('offers none while read-only', async () => {
    const onChange = vi.fn();
    render(<DatePicker readOnly onChange={onChange} presets={[{ label: 'Launch', value: new Date(2026, 9, 14) }]} />);
    await openPicker(/^Choose date, /);
    await userEvent.click(screen.getByRole('button', { name: 'Launch' }));
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('DatePicker typed input', () => {
  function Typed({ onChange, ...props }: Partial<DatePickerSingleProps> & { onChange: (date: Date | undefined) => void }) {
    const [value, setValue] = useState<Date | undefined>();
    return (
      <UiLabelsProvider labels={{ fieldError: { invalidDate: 'Write a date.' } }}>
      <form aria-label="Invoice" onSubmit={(event) => event.preventDefault()}>
        <Field name="due">
          <FieldLabel>Due</FieldLabel>
          <DatePicker allowInput locale={enGB} {...props} value={value} onChange={(next) => { onChange(next); setValue(next); }} />
          <FieldError match="valueMissing">Choose a due date.</FieldError>
          <FieldError match="customError" />
        </Field>
      </form>
      </UiLabelsProvider>
    );
  }

  it('takes a typed date, names the input from its field and submits it', async () => {
    const onChange = vi.fn();
    render(<Typed required onChange={onChange} />);
    await act(settle);
    const input = screen.getByRole('textbox', { name: 'Due' });
    await userEvent.type(input, '20/10/2026');
    await userEvent.tab();
    await act(settle);
    expect(onChange).toHaveBeenLastCalledWith(new Date(2026, 9, 20));
    const form = screen.getByRole<HTMLFormElement>('form');
    expect([...new FormData(form).entries()]).toEqual([['due', '2026-10-20']]);
    expect(form.checkValidity()).toBe(true);
  });

  it('focuses the input from the label, and holds up an empty or wrong one', async () => {
    const onChange = vi.fn();
    render(<Typed required onChange={onChange} max={new Date(2026, 9, 31)} />);
    await act(settle);
    await userEvent.click(screen.getByText('Due'));
    const input = screen.getByRole('textbox', { name: 'Due' });
    expect(input).toHaveFocus();
    const form = screen.getByRole<HTMLFormElement>('form');
    act(() => { expect(form.reportValidity()).toBe(false); });
    await act(settle);
    expect(screen.getByText('Choose a due date.')).toBeInTheDocument();
    await userEvent.type(input, 'someday');
    await userEvent.tab();
    await act(settle);
    act(() => { expect(form.reportValidity()).toBe(false); });
    await act(settle);
    expect(screen.getByText('Write a date.')).toBeInTheDocument();
    expect(onChange.mock.calls.filter(([date]) => date)).toEqual([]);
  });

  it('opens the calendar from its button and clears back to the input', async () => {
    const onChange = vi.fn();
    render(<Typed clearable required onChange={onChange} />);
    await openPicker('Choose date');
    await userEvent.click(dayCell(15));
    await act(settle);
    expect(onChange.mock.lastCall?.[0]?.getDate()).toBe(15);
    expect(screen.queryByText('Choose a due date.')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
    await act(settle);
    expect(onChange).toHaveBeenLastCalledWith(undefined);
    expect(screen.getByRole('textbox', { name: 'Due' })).toHaveFocus();
  });

  it('clears the error of a field without a name once a day is picked', async () => {
    function Host() {
      const [value, setValue] = useState<Date | undefined>();
      return (
        <form aria-label="Invoice">
          <Field>
            <FieldLabel>Due</FieldLabel>
            <DatePicker allowInput required value={value} onChange={setValue} />
            <FieldError match="valueMissing">Choose a due date.</FieldError>
          </Field>
        </form>
      );
    }
    render(<Host />);
    await act(settle);
    const form = screen.getByRole<HTMLFormElement>('form');
    act(() => { expect(form.reportValidity()).toBe(false); });
    await act(settle);
    expect(screen.getByText('Choose a due date.')).toBeInTheDocument();
    await openPicker('Choose date');
    await userEvent.click(dayCell(15));
    await act(settle);
    expect(form.checkValidity()).toBe(true);
    expect(screen.queryByText('Choose a due date.')).toBeNull();
  });

  it('types both ends of a range, each with its name', async () => {
    const onChange = vi.fn<(range: DateRange | undefined) => void>();
    render(
      <DatePicker mode="range" allowInput aria-label="Stay" locale={enGB} onChange={onChange}
        value={{ from: new Date(2026, 9, 5), to: new Date(2026, 9, 8) }} />,
    );
    await act(settle);
    const group = within(screen.getByRole('group', { name: 'Stay' }));
    expect(group.getByRole('textbox', { name: 'Start date' })).toHaveValue('05/10/2026');
    const end = group.getByRole('textbox', { name: 'End date' });
    await userEvent.clear(end);
    await userEvent.type(end, '12/10/2026{Enter}');
    await act(settle);
    expect(onChange.mock.lastCall?.[0]).toEqual({ from: new Date(2026, 9, 5), to: new Date(2026, 9, 12) });
  });

  it('names a lone input, and keeps the button for other units and triggers', () => {
    const view = render(<DatePicker allowInput onChange={vi.fn()} />);
    expect(screen.getByRole('textbox', { name: 'Choose date' })).toBeInTheDocument();
    view.rerender(<DatePicker allowInput granularity="month" onChange={vi.fn()} />);
    expect(screen.queryByRole('textbox')).toBeNull();
    view.rerender(<DatePicker allowInput onChange={vi.fn()}>Pick</DatePicker>);
    expect(screen.queryByRole('textbox')).toBeNull();
  });
});

describe('DatePicker time', () => {
  function Timed({ onChange, onSubmit }: { onChange: (date: Date | undefined) => void; onSubmit?: () => void }) {
    const [value, setValue] = useState<Date | undefined>();
    return (
      <form aria-label="Meeting" onSubmit={(event) => { event.preventDefault(); onSubmit?.(); }}>
        <Field name="at">
          <FieldLabel>At</FieldLabel>
          <DatePicker showTime showMonthYearSelect locale={enGB} min={new Date(2026, 9, 1)} max={new Date(2026, 9, 31)}
            value={value} onChange={(next) => { onChange(next); setValue(next); }} />
        </Field>
        <button type="submit">Save</button>
      </form>
    );
  }
  const entries = () => [...new FormData(screen.getByRole<HTMLFormElement>('form')).entries()];

  it('keeps the time across days, stays open, and submits both under the field name only', async () => {
    const onChange = vi.fn();
    const onSubmit = vi.fn();
    render(<Timed onChange={onChange} onSubmit={onSubmit} />);
    await act(settle);
    expect(entries()).toEqual([]);
    await openPicker(/^At/);
    await userEvent.click(dayCell(15));
    await act(settle);
    expect(onChange).toHaveBeenLastCalledWith(new Date(2026, 9, 15, 0, 0));
    const time = within(screen.getByRole('group', { name: 'Time' }));
    const [hour] = time.getAllByRole('spinbutton');
    if (!hour) throw new Error('No hour segment');
    await userEvent.click(hour);
    await userEvent.keyboard('1430');
    await act(settle);
    expect(onChange).toHaveBeenLastCalledWith(new Date(2026, 9, 15, 14, 30));
    await userEvent.click(dayCell(16));
    await act(settle);
    expect(onChange).toHaveBeenLastCalledWith(new Date(2026, 9, 16, 14, 30));
    expect(entries()).toEqual([['at', '2026-10-16T14:30']]);
    await userEvent.click(hour);
    await userEvent.keyboard('{Enter}');
    await act(settle);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: /^At/ })).toHaveTextContent('Oct 16, 2026, 14:30');
  });

  it('takes a time only once there is a day', async () => {
    render(<DatePicker showTime onChange={vi.fn()} />);
    await openPicker(/^Choose date, /);
    expect(screen.getByRole('group', { name: 'Time' })).toHaveAttribute('data-disabled');
  });
});

describe('DatePicker multiple days', () => {
  it('adds and removes days while open, and submits each', async () => {
    const onChange = vi.fn<(days: Date[]) => void>();
    function Host() {
      const [value, setValue] = useState<Date[]>([new Date(2026, 9, 14)]);
      return (
        <form aria-label="Shifts">
          <Field name="days">
            <FieldLabel>Days</FieldLabel>
            <DatePicker mode="multiple" clearable showMonthYearSelect value={value} onChange={(next) => { onChange(next); setValue(next); }} />
          </Field>
        </form>
      );
    }
    render(<Host />);
    await act(settle);
    const trigger = screen.getByRole('button', { name: /^Days/ });
    expect(trigger).toHaveTextContent('Oct 14, 2026');
    await openPicker(/^Days/);
    expect(dayCell(14)).toHaveFocus();
    await userEvent.click(dayCell(16));
    await act(settle);
    expect(onChange.mock.lastCall?.[0]).toEqual([new Date(2026, 9, 14), new Date(2026, 9, 16)]);
    expect(screen.getByRole('dialog', { name: 'Choose dates' })).toBeInTheDocument();
    expect(trigger).toHaveTextContent('2 selected');
    const form = screen.getByRole<HTMLFormElement>('form');
    expect([...new FormData(form).entries()]).toEqual([['days', '2026-10-14'], ['days', '2026-10-16']]);
    await userEvent.click(dayCell(14));
    await act(settle);
    expect(onChange.mock.lastCall?.[0]).toEqual([new Date(2026, 9, 16)]);
    await userEvent.keyboard('{Escape}');
    await act(settle);
    expect(trigger).toHaveFocus();
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
    await act(settle);
    expect(onChange.mock.lastCall?.[0]).toEqual([]);
  });

  it('keeps to unavailable days and read-only', async () => {
    const onChange = vi.fn();
    const value = [new Date(2026, 9, 14)];
    const view = render(<DatePicker mode="multiple" value={value} unavailable={WEEKEND} onChange={onChange} />);
    await openPicker(/^Choose dates, /);
    await userEvent.click(dayCell(17));
    view.rerender(<DatePicker mode="multiple" readOnly value={value} onChange={onChange} />);
    await act(settle);
    await userEvent.click(dayCell(16));
    expect(onChange).not.toHaveBeenCalled();
  });
});
