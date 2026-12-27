import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'bun:test';
import { tr } from 'date-fns/locale';
import { FiltersBar, isCustomFilterSavable, type AppFieldDefinition, type FilterBarLayout } from '../src';
import { useFiltersBar } from '../src/useFiltersBar';
import { applyFilterOrder, layoutToFilterItems } from '../src/lib/filter-items';

const fields: AppFieldDefinition[] = [
  { id: 'q', name: 'Headline', type: 'text', allowedFilterTypes: ['search'] },
  { id: 'status', name: 'Status', type: 'select', allowedFilterTypes: ['select', 'multiSelect'], options: ['open'] },
  { id: 'due', name: 'Deadline', type: 'date', allowedFilterTypes: ['dateSingle', 'dateRange'] },
];
const defaultFilters: FilterBarLayout = [
  { fieldId: 'q', filterType: 'search', order: 0 },
  { fieldId: 'status', filterType: 'select', order: 1 },
];

describe('filter state and layout changes', () => {
  it('retains the edited order and refreshes options and translated labels independently', () => {
    const { result, rerender } = renderHook(
      ({ options, name, initialLayout }: { options: string[]; name: string; initialLayout?: FilterBarLayout }) =>
        useFiltersBar({ config: {
          fields: [fields[0], { ...fields[1], options, name }],
          defaultFilters: defaultFilters.map((item) => ({ ...item })),
          initialLayout,
        } }),
      { initialProps: { options: ['open'], name: 'Status' } }
    );
    const items = result.current.filterBarItems;
    act(() => result.current.setFilterBarItems(applyFilterOrder(items, [items[1].id, items[0].id])));
    rerender({ options: ['closed'], name: 'Durum' });
    expect(result.current.filterBarItems[0]).toMatchObject({
      id: items[1].id, label: 'Durum', options: [{ value: 'closed', label: 'Closed' }],
    });
    rerender({ options: [], name: 'Status', initialLayout: [defaultFilters[0]] });
    expect(result.current.filterBarItems.map((item) => item.fieldId)).toEqual(['q']);
  });

  it('keeps field identity when a host echoes the saved order', () => {
    const ids = layoutToFilterItems(defaultFilters, fields).map((item) => item.id);
    const reversed = defaultFilters.map((item) => ({ ...item, order: 1 - item.order }));
    expect(layoutToFilterItems(reversed, fields).map((item) => item.id)).toEqual(ids.reverse());
  });

  it('removes orphaned filter values and retains the other controls', () => {
    const onFiltersChange = vi.fn();
    const { result } = renderHook(() => useFiltersBar({
      config: { fields, defaultFilters, initialFilters: { q: 'news', status: 'open' }, onFiltersChange },
    }));
    act(() => result.current.handleRemoveFilter(result.current.filterBarItems[1].id));
    expect(result.current.filters).toEqual({ q: 'news' });
    expect(onFiltersChange).toHaveBeenLastCalledWith({ q: 'news' });
  });

  it('applies only changed seeds when an inline config is rebuilt', () => {
    const { result, rerender } = renderHook((status: string) => useFiltersBar({
      config: { fields, defaultFilters, initialFilters: { q: 'seed', status, tags: ['desk'] } },
    }), { initialProps: 'open' });
    act(() => result.current.updateFilters({ q: 'typed', tags: ['local'] }));
    rerender('closed');
    expect(result.current.filters).toEqual({ q: 'typed', tags: ['local'], status: 'closed' });
  });

  it('clears an incompatible value when the same field changes control type', () => {
    const { result } = renderHook(() => useFiltersBar({
      config: { fields, defaultFilters, initialFilters: { status: 'open' } },
    }));
    const item = result.current.filterBarItems[1];
    act(() => result.current.handleEditFilter(item));
    act(() => result.current.handleSaveFilterItem({ ...item, type: 'multiSelect' }));
    expect(result.current.filters).toEqual({});
  });

  it('cancels an outstanding search when clearing all filters', async () => {
    const onFiltersChange = vi.fn();
    render(<FiltersBar config={{ fields, defaultFilters, initialFilters: { status: 'open' }, onFiltersChange }} />);
    fireEvent.input(screen.getByPlaceholderText('Search...'), { target: { value: 'draft' } });
    expect(screen.getByRole('searchbox', { name: 'Headline' })).toHaveValue('draft');
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    await act(() => new Promise<void>((resolve) => setTimeout(resolve, 360)));
    expect(screen.getByPlaceholderText('Search...')).toHaveValue('');
    expect(onFiltersChange).toHaveBeenCalledTimes(1);
    expect(onFiltersChange).toHaveBeenLastCalledWith({});
  });

  it('keeps an unfinished search when entering edit mode', () => {
    render(<FiltersBar config={{ fields, defaultFilters }} />);
    const input = screen.getByPlaceholderText('Search...');
    fireEvent.input(input, { target: { value: 'draft' } });
    fireEvent.click(screen.getByRole('button', { name: 'Edit filter bar' }));
    expect(screen.getByPlaceholderText('Search...')).toHaveValue('draft');
  });

  it('ignores invalid date objects without crashing the localized date picker', () => {
    const dates: FilterBarLayout = [{ fieldId: 'due', filterType: 'dateSingle', order: 0 }];
    const { rerender } = render(<FiltersBar locale={tr} config={{ fields, defaultFilters: dates,
      initialFilters: { due: new Date(NaN) } }} />);
    expect(screen.getByText('Deadline')).toBeInTheDocument();
    rerender(<FiltersBar locale={tr} config={{ fields, defaultFilters: dates,
      initialFilters: { due: new Date(2026, 1, 12) } }} />);
    expect(screen.getByText(/Şub/)).toBeInTheDocument();
  });

  it('blocks a blank OR branch that would match the whole collection', () => {
    const rule = { id: 'r', field: 'q', condition: 'contains', value: 'news' };
    expect(isCustomFilterSavable({ name: 'News', groups: [{
      id: 'g', rules: [rule, { id: 'empty', field: '', condition: '', value: '' }], logic: ['OR'],
    }] })).toBe(false);
    expect(isCustomFilterSavable({ name: 'News', groups: [{
      id: 'g', rules: [rule], groups: [{ id: 'nested', rules: [], logic: [] }], logic: ['OR'],
    }] })).toBe(false);
  });
});
