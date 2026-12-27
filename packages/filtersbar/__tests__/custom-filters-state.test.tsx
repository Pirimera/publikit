import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'bun:test';
import { FiltersBar } from '../src/FiltersBar';
import {
  filterItemsByCustomFilters,
  isCustomFilterSavable,
} from '../src/lib/custom-filters';
import { hasActiveFilters } from '../src/lib/filter-state';
import type { AppFieldDefinition, CustomFilter, DefaultFilterConfig, FilterState } from '../src/types';

afterEach(() => {
  cleanup();
});

const URGENT: CustomFilter = {
  id: 'urgent',
  name: 'Urgent',
  color: 'red',
  groups: [{
    id: 'g',
    rules: [{ id: 'r', field: 'priority', condition: 'is', value: 'urgent' }],
    logic: [],
  }],
};

const FIELDS: AppFieldDefinition[] = [
  { id: 'title', name: 'Title', type: 'text', allowedFilterTypes: ['search'] },
  { id: 'priority', name: 'Priority', type: 'select', allowedFilterTypes: ['select'], options: ['urgent', 'low'] },
];
const DEFAULTS: DefaultFilterConfig[] = [{ fieldId: 'priority', filterType: 'select', order: 0 }];

describe('custom filter selection', () => {
  const items = [{ priority: 'urgent' }, { priority: 'low' }];

  it('applies only active filters', () => {
    expect(filterItemsByCustomFilters(items, { customFilters: [URGENT] })).toHaveLength(2);
    expect(
      filterItemsByCustomFilters(items, { customFilters: [URGENT], activeCustomFilterIds: ['urgent'] })
    ).toEqual([{ priority: 'urgent' }]);
  });

  it('does not count saved definitions as active filters', () => {
    expect(hasActiveFilters({ customFilters: [URGENT] })).toBe(false);
    expect(hasActiveFilters({ customFilters: [URGENT], activeCustomFilterIds: ['urgent'] })).toBe(true);
    expect(hasActiveFilters({ customFilters: [URGENT], activeCustomFilterIds: ['deleted'] })).toBe(false);
  });

  it('only saves named filters whose started rules are complete', () => {
    expect(isCustomFilterSavable(URGENT)).toBe(true);
    expect(isCustomFilterSavable({ ...URGENT, name: '  ' })).toBe(false);
    const halfFilled = { ...URGENT, groups: [{ ...URGENT.groups[0], rules: [{ id: 'r', field: 'priority', condition: 'is' }] }] };
    expect(isCustomFilterSavable(halfFilled)).toBe(false);
    const blank = { ...URGENT, groups: [{ ...URGENT.groups[0], rules: [{ id: 'r', field: '', condition: '' }] }] };
    expect(isCustomFilterSavable(blank)).toBe(false);
  });
});

describe('FiltersBar custom filters', () => {
  function renderBar(initialFilters: Partial<FilterState>, onFiltersChange = vi.fn()) {
    render(<FiltersBar config={{ fields: FIELDS, defaultFilters: DEFAULTS, initialFilters, onFiltersChange }} />);
    return onFiltersChange;
  }

  it('shows applied filters as chips; X stops applying but keeps the definition', () => {
    const onFiltersChange = renderBar({ customFilters: [URGENT], activeCustomFilterIds: ['urgent'] });

    fireEvent.click(screen.getByRole('button', { name: 'Stop applying Urgent' }));

    expect(onFiltersChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ customFilters: [URGENT], activeCustomFilterIds: [] })
    );
    expect(screen.queryByRole('list', { name: 'Applied filters' })).not.toBeInTheDocument();
  });

  it('clears values and applied filters but keeps saved definitions', () => {
    const onFiltersChange = renderBar({ customFilters: [URGENT], activeCustomFilterIds: ['urgent'], title: 'x' });

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));

    expect(onFiltersChange).toHaveBeenLastCalledWith({ customFilters: [URGENT] });
  });

  it('reports applied ids changed by the host once', () => {
    const onFiltersChange = vi.fn();
    const onActiveChange = vi.fn();
    const config = { fields: FIELDS, defaultFilters: DEFAULTS, initialFilters: { customFilters: [URGENT] }, onFiltersChange };
    const { rerender } = render(
      <FiltersBar config={config} activeCustomFilterIds={[]} onActiveCustomFilterIdsChange={onActiveChange} />
    );
    expect(onFiltersChange).not.toHaveBeenCalled();

    rerender(<FiltersBar config={config} activeCustomFilterIds={['urgent']} onActiveCustomFilterIdsChange={onActiveChange} />);
    rerender(<FiltersBar config={config} activeCustomFilterIds={['urgent']} onActiveCustomFilterIdsChange={onActiveChange} />);

    expect(onFiltersChange).toHaveBeenCalledTimes(1);
    expect(onFiltersChange).toHaveBeenLastCalledWith(expect.objectContaining({ activeCustomFilterIds: ['urgent'] }));
    expect(onActiveChange).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Stop applying Urgent' }));
    expect(onActiveChange).toHaveBeenCalledWith([]);
  });
});
