import { afterEach, describe, expect, it, vi } from 'bun:test';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { tr } from 'date-fns/locale';
import { useState } from 'react';
import {
  Cascader,
  DatePicker,
  Field,
  FieldLabel,
  LanguageSelector,
  MultiSelect,
  NumberScrubber,
  OTPInput,
  OTPInputGroup,
  OTPInputSlot,
  SearchInput,
  TagInput,
  ToggleGroup,
  ToggleGroupItem,
  TreeSelect,
  type DatePickerSingleProps,
  type DateRange,
} from '../src';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  document.documentElement.removeAttribute('lang');
});

const LANGUAGES = { en: { name: 'English' }, tr: { name: 'Türkçe' } };

describe('LanguageSelector', () => {
  it('is chosen from with the keyboard, without a search field', async () => {
    const onValueChange = vi.fn();
    render(<LanguageSelector value="en" onValueChange={onValueChange} languages={LANGUAGES} />);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await act(settle);
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await act(settle);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith('tr');
    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('names from a Field', () => {
  it.each([
    ['DatePicker', <DatePicker key="d" value={new Date(2026, 9, 5)} onChange={() => undefined} />, 'Due Choose date, Oct 5, 2026'],
    ['TreeSelect', <TreeSelect key="t" options={[{ value: 'a', label: 'Design' }]} value="a" onValueChange={() => undefined} />, 'Due Design'],
    ['Cascader', <Cascader key="c" options={[{ value: 'a', label: 'Design' }]} value="a" onValueChange={() => undefined} />, 'Due Design'],
    ['LanguageSelector', <LanguageSelector key="l" value="tr" onValueChange={() => undefined} languages={LANGUAGES} />, 'Due Türkçe'],
  ])('names the %s trigger by the label and the value', async (_name, control, expected) => {
    render(<Field><FieldLabel>Due</FieldLabel>{control}</Field>);
    await act(settle);
    expect(screen.getByRole('button', { name: expected })).toBeInTheDocument();
  });

  it.each([
    ['TagInput', <TagInput key="t" value={[]} onValueChange={() => undefined} />, 'textbox'],
    ['SearchInput', <SearchInput key="s" value="" onValueChange={() => undefined} />, 'searchbox'],
    ['MultiSelect', <MultiSelect key="m" options={['a']} value={[]} onValueChange={() => undefined} />, 'combobox'],
  ])('names %s by the label, not by its placeholder', async (_name, control, role) => {
    render(<Field><FieldLabel>Topics</FieldLabel>{control}</Field>);
    await act(settle);
    expect(screen.getByRole(role, { name: 'Topics' })).toBeInTheDocument();
  });

  it('disables a picker with its field, and keeps the value in a name of its own', async () => {
    render(<Field disabled><FieldLabel>Team</FieldLabel><TreeSelect options={[]} onValueChange={() => undefined} /></Field>);
    await act(settle);
    expect(screen.getByRole('button', { name: /^Team/ })).toBeDisabled();
    cleanup();
    render(<Cascader aria-label="City" options={[{ value: 'a', label: 'Ankara' }]} value="a" onValueChange={() => undefined} />);
    expect(screen.getByRole('button', { name: 'City, Ankara' })).toBeInTheDocument();
  });
});

describe('composite fields', () => {
  const options = [{ value: 'a', label: 'Design' }, { value: 'b', label: 'Writing' }];

  it('disables every action even when a picker receives disabled={false}', async () => {
    const change = vi.fn();
    render(
      <>
        <Field disabled><FieldLabel>Tags</FieldLabel><TagInput value={['alpha']} onValueChange={change} /></Field>
        <Field disabled><FieldLabel>Team</FieldLabel><TreeSelect disabled={false} options={options} onValueChange={change} /></Field>
        <Field disabled><FieldLabel>Group</FieldLabel><Cascader disabled={false} options={options} onValueChange={change} /></Field>
      </>,
    );
    await act(settle);
    expect(screen.getByRole('textbox')).toBeDisabled();
    for (const button of screen.getAllByRole('button')) {
      await userEvent.click(button);
      expect(button).toBeDisabled();
    }
    expect(change).not.toHaveBeenCalled();
    expect(screen.queryByRole('tree')).toBeNull();
  });

  it('submits only committed tags, including after removal and disabling', async () => {
    function Host({ disabled }: { disabled: boolean }) {
      const [tags, setTags] = useState(['alpha', 'beta']);
      return (
        <form aria-label="Editor">
          <Field name="tags" disabled={disabled}>
            <FieldLabel>Tags</FieldLabel><TagInput value={tags} onValueChange={setTags} />
          </Field>
        </form>
      );
    }
    const view = render(<Host disabled={false} />);
    const entries = () => [...new FormData(screen.getByRole<HTMLFormElement>('form')).entries()];
    await userEvent.click(screen.getByRole('button', { name: 'Remove alpha' }));
    await userEvent.type(screen.getByRole('textbox'), 'gamma{Enter}draft');
    expect(entries()).toEqual([['tags', 'beta'], ['tags', 'gamma']]);
    view.rerender(<Host disabled />);
    expect(entries()).toEqual([]);
  });

  it.each([
    ['tree', <TreeSelect key="t" options={options} value="a" onValueChange={() => undefined} />, ['a']],
    ['multiple tree', <TreeSelect key="m" selectionMode="multiple" options={options} value={['b', 'a']} onValueChange={() => undefined} />, ['b', 'a']],
    ['cascader', <Cascader key="c" options={options} value="b" onValueChange={() => undefined} />, ['b']],
    ['language', <LanguageSelector key="l" languages={LANGUAGES} value="tr" onValueChange={() => undefined} />, ['tr']],
    ['searchable language', <LanguageSelector key="s" languages={LANGUAGES} searchable value="tr" onValueChange={() => undefined} />, ['tr']],
  ] as const)('submits the %s value under its field name only while enabled', async (_name, picker, values) => {
    const form = (disabled: boolean) => (
      <form aria-label="Editor"><Field name="choice" disabled={disabled}><FieldLabel>Choice</FieldLabel>{picker}</Field></form>
    );
    const view = render(form(false));
    const read = () => new FormData(screen.getByRole<HTMLFormElement>('form')).getAll('choice');
    await act(settle);
    expect(read()).toEqual(values);
    await userEvent.click(screen.getByRole('button'));
    await act(settle);
    expect(read()).toEqual(values);
    view.rerender(form(true));
    await act(settle);
    expect(read()).toEqual([]);
    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'false');
    view.rerender(form(false));
    await act(settle);
    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes an open month picker when its field becomes disabled', async () => {
    const picker = (disabled: boolean) => (
      <Field disabled={disabled}><FieldLabel>Month</FieldLabel>
        <DatePicker disabled={false} granularity="month" onChange={() => undefined} />
      </Field>
    );
    const view = render(picker(false));
    const trigger = screen.getByRole('button');
    await userEvent.click(trigger);
    await act(settle);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    view.rerender(picker(true));
    await act(settle);
    expect(trigger).toBeDisabled();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('SearchInput with a debounce', () => {
  it('follows a reset by the parent after it reported', () => {
    vi.useFakeTimers();
    const reported: string[] = [];
    function Host() {
      const [value, setValue] = useState('');
      return (
        <>
          <SearchInput value={value} debounceMs={200} onValueChange={(next) => { reported.push(next); setValue(next); }} />
          <button type="button" onClick={() => setValue('')}>Clear filters</button>
        </>
      );
    }
    render(<Host />);
    fireEvent.input(screen.getByRole('searchbox'), { target: { value: 'abc' } });
    act(() => { vi.advanceTimersByTime(200); });
    fireEvent.click(screen.getByText('Clear filters'));
    act(() => { vi.advanceTimersByTime(400); });
    expect(screen.getByRole('searchbox')).toHaveValue('');
    expect(reported).toEqual(['abc']);
  });
});

describe('TagInput', () => {
  function Host({ onChange }: { onChange?: (tags: string[]) => void }) {
    const [tags, setTags] = useState(['a', 'b']);
    return <TagInput aria-label="Tags" value={tags} onValueChange={(next) => { setTags(next); onChange?.(next); }} />;
  }

  it('moves the focus to the field when a tag is removed', async () => {
    render(<Host />);
    screen.getByRole('button', { name: 'Remove a' }).focus();
    await userEvent.keyboard('{Enter}');
    expect(screen.queryByRole('button', { name: 'Remove a' })).toBeNull();
    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  it('leaves Safari’s composing Enter alone', () => {
    const onChange = vi.fn();
    render(<Host onChange={onChange} />);
    const field = screen.getByRole('textbox');
    fireEvent.change(field, { target: { value: 'かん' } });
    fireEvent.keyDown(field, { key: 'Enter', keyCode: 229 });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('pastes over the selected text', () => {
    const onChange = vi.fn();
    render(<Host onChange={onChange} />);
    const field = screen.getByRole<HTMLInputElement>('textbox');
    fireEvent.change(field, { target: { value: 'foo' } });
    field.setSelectionRange(0, 3);
    fireEvent.paste(field, { clipboardData: { getData: () => 'x,y' } });
    expect(onChange).toHaveBeenLastCalledWith(['a', 'b', 'x', 'y']);
  });
});

describe('NumberScrubber', () => {
  it('keeps a read-only value and submits the unrounded number', async () => {
    const onChange = vi.fn();
    render(<form data-testid="form"><NumberScrubber aria-label="Width" name="width" readOnly value={12.345} onChange={onChange} /></form>);
    await act(settle);
    await userEvent.type(screen.getByRole('textbox'), '{ArrowUp}');
    await userEvent.click(screen.getByRole('button', { name: 'Increase' }));
    expect(onChange).not.toHaveBeenCalled();
    expect([...new FormData(screen.getByTestId<HTMLFormElement>('form')).entries()]).toEqual([['width', '12.345']]);
  });
});

describe('OTPInput', () => {
  it('takes the name of its field', async () => {
    render(<Field name="otp"><FieldLabel>Code</FieldLabel><OTPInput maxLength={1}><OTPInputGroup><OTPInputSlot index={0} /></OTPInputGroup></OTPInput></Field>);
    await act(settle);
    expect(document.querySelector('input')).toHaveAttribute('name', 'otp');
  });
});

describe('ToggleGroup', () => {
  it('needs to be told that it holds several values', () => {
    // @ts-expect-error -- an array value without `type="multiple"` or `multiple`
    const group = <ToggleGroup defaultValue={['a']} aria-label="Marks"><ToggleGroupItem value="a">A</ToggleGroupItem></ToggleGroup>;
    expect(group.props.defaultValue).toEqual(['a']);
  });
});

describe('DatePicker periods and bounds', () => {
  const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
  const open = async (props: Partial<DatePickerSingleProps>) => {
    const onChange = vi.fn();
    render(<DatePicker onChange={onChange} aria-label="Date" {...props} />);
    await userEvent.click(screen.getByRole('button', { name: /^Date/ }));
    await act(settle);
    return onChange;
  };

  it('keeps a whole month whole when it moves', () => {
    const onChange = vi.fn<(range: DateRange | undefined) => void>();
    render(<DatePicker mode="range" granularity="month" showNavigation value={{ from: new Date(2026, 3, 1), to: new Date(2026, 3, 30) }} onChange={onChange} />);
    press('Next');
    expect(onChange.mock.lastCall?.[0]?.from).toEqual(new Date(2026, 4, 1));
    expect(onChange.mock.lastCall?.[0]?.to?.getDate()).toBe(31);
  });

  it('shifts a selected week by a day without stretching it or its label', () => {
    const onChange = vi.fn<(range: DateRange | undefined) => void>();
    const picker = (value: DateRange | undefined) => (
      <DatePicker mode="range" value={value} granularity="week" weekStartsOn={1} navigationUnit="day" showNavigation onChange={onChange} />
    );
    const original = { from: new Date(2026, 9, 12), to: new Date(2026, 9, 18) };
    const host = render(picker(original));
    press('Next');
    const next = onChange.mock.lastCall?.[0];
    expect(next).toEqual({ from: new Date(2026, 9, 13), to: new Date(2026, 9, 19) });
    host.rerender(picker(next));
    expect(screen.getByText('Oct 13 - Oct 19, 2026')).toBeInTheDocument();
    press('Previous');
    expect(onChange.mock.lastCall?.[0]).toEqual(original);
  });

  it('checks a custom Today against the bounds even if today itself is allowed', () => {
    const onChange = vi.fn();
    const day = new Date();
    render(<DatePicker min={day} max={day} showToday getTodayValue={() => new Date(day.getFullYear() + 1, 0, 1)} onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Today' })).toBeDisabled();
    press('Today');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('clips a custom Today range to the allowed days and rejects a disjoint one', () => {
    const onChange = vi.fn<(range: DateRange | undefined) => void>();
    const picker = (from: Date) => (
      <DatePicker mode="range" showToday min={new Date(2026, 4, 5)} max={new Date(2026, 4, 10)}
        getTodayValue={() => ({ from, to: new Date(2026, 4, 12) })} onChange={onChange} />
    );
    const view = render(picker(new Date(2026, 4, 1)));
    press('Today');
    expect(onChange.mock.lastCall?.[0]).toEqual({ from: new Date(2026, 4, 5), to: new Date(2026, 4, 10, 23, 59, 59, 999) });
    view.rerender(picker(new Date(2026, 4, 11)));
    expect(screen.getByRole('button', { name: 'Today' })).toBeDisabled();
  });

  it('stops Previous, Next and Today at min and max', () => {
    const day = new Date(2026, 9, 20);
    render(<DatePicker value={day} min={day} max={day} showNavigation showToday onChange={() => undefined} />);
    for (const name of ['Previous', 'Next', 'Today']) expect(screen.getByRole('button', { name })).toBeDisabled();
  });

  it('keeps the last allowed day of a period that max cuts short', () => {
    const onChange = vi.fn<(range: DateRange | undefined) => void>();
    render(<DatePicker mode="range" granularity="month" showNavigation max={new Date(2026, 4, 10)} value={{ from: new Date(2026, 3, 1), to: new Date(2026, 3, 30) }} onChange={onChange} />);
    press('Next');
    expect(onChange.mock.lastCall?.[0]?.to?.getDate()).toBe(10);
  });

  it('blocks months outside max', async () => {
    await open({ value: new Date(2024, 1, 10), max: new Date(2024, 2, 15), granularity: 'month' });
    expect(screen.getByRole('button', { name: 'Mar' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Dec' })).toBeDisabled();
  });

  it('turns to another year without choosing, then keeps February in February', async () => {
    const onChange = await open({ value: new Date(2024, 1, 29), granularity: 'month', yearRange: { from: 2020, to: 2030 } });
    await userEvent.click(screen.getByRole('combobox', { name: 'Year' }));
    await act(settle);
    await userEvent.click(screen.getByRole('option', { name: '2025' }));
    await act(settle);
    expect(onChange).not.toHaveBeenCalled();
    press('Feb');
    expect(onChange).toHaveBeenCalledWith(new Date(2025, 1, 28));
  });

  it('keeps the 29th when jumping from leap February to March in another year', async () => {
    const onChange = await open({ value: new Date(2024, 1, 29), granularity: 'month', yearRange: { from: 2024, to: 2025 } });
    await userEvent.click(screen.getByRole('combobox', { name: 'Year' }));
    await act(settle);
    await userEvent.click(screen.getByRole('option', { name: '2025' }));
    await act(settle);
    press('Mar');
    expect(onChange).toHaveBeenCalledWith(new Date(2025, 2, 29));
  });

  it('starts the week where the grid does', async () => {
    document.documentElement.lang = 'tr';
    const onChange = await open({ value: new Date(2026, 9, 14), granularity: 'week' });
    const sunday = screen.getAllByRole('gridcell').find((cell) => cell.textContent === '18' && !cell.hasAttribute('data-outside'));
    if (!sunday) throw new Error('no October 18');
    await userEvent.click(sunday);
    expect(onChange).toHaveBeenCalledWith(new Date(2026, 9, 12));
  });

  it('formats and counts by the given locale', async () => {
    const onChange = await open({ value: new Date(2026, 9, 14), granularity: 'week', locale: tr });
    const sunday = screen.getAllByRole('gridcell').find((cell) => cell.textContent === '18' && !cell.hasAttribute('data-outside'));
    if (!sunday) throw new Error('no October 18');
    await userEvent.click(sunday);
    expect(onChange).toHaveBeenCalledWith(new Date(2026, 9, 12));
  });
});