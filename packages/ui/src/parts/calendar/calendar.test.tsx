import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { afterEach, describe, expect, it, vi } from 'bun:test';
import { UiLabelsProvider } from '../../labels/ui-labels';
import { Field, FieldLabel } from '../field';
import { Calendar } from './calendar';

function dayCell(day: number): HTMLElement {
  const cell = screen
    .getAllByRole('gridcell')
    .find((node) => node.textContent === String(day) && !node.hasAttribute('data-outside'));
  if (!cell) throw new Error(`No in-month cell for day ${day}`);
  return cell;
}

afterEach(cleanup);

async function choose(select: string, option: string) {
  await userEvent.click(screen.getByRole('combobox', { name: select }));
  await act(settle);
  await userEvent.click(screen.getByRole('option', { name: option }));
  await act(settle);
}
describe('Calendar', () => {
  it('applies per-day classes from ISO day state', () => {
    render(
      <Calendar
        mode="single"
        defaultMonth="2026-10"
        dayClassName={(day) => (day.date === '2026-10-15' ? 'has-items' : undefined)}
      />,
    );
    expect(dayCell(15)).toHaveClass('has-items');
    expect(dayCell(16)).not.toHaveClass('has-items');
  });

  it('jumps to a month and a year without changing the value', async () => {
    const onValueChange = vi.fn();
    const onMonthChange = vi.fn();
    render(
      <UiLabelsProvider labels={{ datePicker: { month: 'Ay', year: 'Yıl' } }}>
        <Calendar
          showMonthYearSelect
          locale="tr"
          defaultMonth="2026-10"
          min="1950-01-01"
          max="2026-12-31"
          onValueChange={onValueChange}
          onMonthChange={onMonthChange}
        />
      </UiLabelsProvider>,
    );
    await userEvent.click(screen.getByRole('combobox', { name: 'Yıl' }));
    await act(settle);
    expect(screen.getAllByRole('option')[0]).toHaveTextContent('1950');
    await userEvent.click(screen.getByRole('option', { name: '1990' }));
    await act(settle);
    await choose('Ay', 'Mart');
    expect(onMonthChange.mock.lastCall?.[0]).toBe('1990-03');
    expect(onMonthChange.mock.lastCall?.[1]).toMatchObject({ reason: 'select-change' });
    expect(screen.getByRole('combobox', { name: 'Ay' })).toHaveTextContent('Mart');
    expect(screen.getByRole('grid', { name: 'Mart 1990' })).toBeInTheDocument();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('stops at the month of min when the year would pass it', async () => {
    render(<Calendar showMonthYearSelect locale="en" defaultMonth="2026-02" min="2025-06-10" max="2026-12-31" />);
    await choose('Year', '2025');
    expect(screen.getByRole('grid', { name: 'June 2025' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('combobox', { name: 'Month' }));
    await act(settle);
    expect(screen.getByRole('option', { name: 'May' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('keeps its selects out of a field around it', async () => {
    render(
      <form aria-label="Trip">
        <Field name="day">
          <FieldLabel>Day</FieldLabel>
          <Calendar showMonthYearSelect locale="en" defaultMonth="2026-10" />
        </Field>
      </form>,
    );
    await act(settle);
    expect([...new FormData(screen.getByRole<HTMLFormElement>('form')).keys()]).toEqual([]);
    const [month, year] = screen.getAllByRole('combobox');
    expect(month).toHaveAccessibleName('Month');
    expect(year?.id).not.toBe(month?.id);
  });

  it('captions each grid when the selects stand for several months', () => {
    const { container, rerender } = render(<Calendar showMonthYearSelect months={2} locale="en" defaultMonth="2026-10" />);
    expect([...container.querySelectorAll('caption')].map((node) => node.textContent)).toEqual(['October 2026', 'November 2026']);
    rerender(<Calendar months={2} locale="en" defaultMonth="2026-10" />);
    expect(container.querySelector('caption')).toBeNull();
    expect(screen.queryByRole('combobox')).toBeNull();
  });

  it('numbers the weeks the way the week start counts them', () => {
    const numbers = () => screen.getAllByRole('rowheader').map((node) => node.textContent);
    const view = render(
      <UiLabelsProvider labels={{ weekNumber: (week) => `${week}. hafta` }}>
        <Calendar showWeekNumbers locale="en" weekStartsOn={1} defaultMonth="2027-01" />
      </UiLabelsProvider>,
    );
    // January 1, 2027 is a Friday: ISO counts it in the last week of 2026.
    expect(numbers()).toEqual(['53', '1', '2', '3', '4']);
    expect(screen.getByRole('rowheader', { name: '53. hafta' })).toBeInTheDocument();
    expect(screen.getAllByRole('columnheader')).toHaveLength(7);
    view.rerender(<Calendar showWeekNumbers locale="en" weekStartsOn={0} showOutsideDays={false} fixedWeeks defaultMonth="2027-01" />);
    expect(numbers()).toEqual(['1', '2', '3', '4', '5', '6']);
    expect(screen.getAllByRole('gridcell')).toHaveLength(31);
  });

  it('moves the focus through days only', async () => {
    render(<Calendar showWeekNumbers locale="en" weekStartsOn={1} defaultValue="2026-10-11" />);
    dayCell(11).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(dayCell(12)).toHaveFocus();
  });
});
