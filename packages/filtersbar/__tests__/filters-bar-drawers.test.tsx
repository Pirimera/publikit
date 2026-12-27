import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import axe from 'axe-core';
import { enUS, tr } from 'date-fns/locale';
import { afterEach, describe, expect, it, vi } from 'bun:test';
import { FiltersBar } from '../src/FiltersBar';
import type { AppFieldDefinition, CustomFilter, DefaultFilterConfig, FilterState } from '../src/types';

afterEach(() => {
  cleanup();
});

async function expectNoSeriousViolations(container: HTMLElement) {
  const results = await axe.run(container, { rules: { region: { enabled: false } } });
  const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serious).toEqual([]);
}

const URGENT: CustomFilter = {
  id: 'urgent',
  name: 'Urgent',
  color: 'red',
  groups: [{ id: 'g', rules: [{ id: 'r', field: 'priority', condition: 'is', value: 'urgent' }], logic: [] }],
};

const FIELDS: AppFieldDefinition[] = [
  { id: 'title', name: 'Title', type: 'text', allowedFilterTypes: ['search'] },
  { id: 'priority', name: 'Priority', type: 'select', allowedFilterTypes: ['select', 'multiSelect', 'pill'], options: ['urgent', 'low'] },
  { id: 'published', name: 'Published', type: 'date', allowedFilterTypes: ['dateRange'] },
];
const DEFAULTS: DefaultFilterConfig[] = [
  { fieldId: 'title', filterType: 'search', order: 0 },
  { fieldId: 'published', filterType: 'dateRange', order: 1 },
];

function renderBar(initialFilters: Partial<FilterState> = {}) {
  const onFiltersChange = vi.fn();
  const view = render(
    <FiltersBar locale={enUS} config={{ fields: FIELDS, defaultFilters: DEFAULTS, initialFilters, onFiltersChange }} />
  );
  return { onFiltersChange, ...view };
}

describe('FiltersBar drawers', () => {
  it('has no serious accessibility violations in the bar', async () => {
    const { container } = renderBar({ customFilters: [URGENT], activeCustomFilterIds: ['urgent'] });
    await expectNoSeriousViolations(container);
  });

  it('applies a saved filter from the custom filters drawer', async () => {
    const { onFiltersChange, baseElement } = renderBar({ customFilters: [URGENT] });
    fireEvent.click(screen.getByRole('button', { name: /^Filters/ }));

    const apply = await screen.findByRole('switch', { name: 'Apply Urgent' });
    expect(screen.getByRole('button', { name: 'Create Filter' })).toBeDisabled();
    await act(() => expectNoSeriousViolations(baseElement));

    fireEvent.click(apply);
    expect(onFiltersChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ customFilters: [URGENT], activeCustomFilterIds: ['urgent'] })
    );
  });

  it('asks before deleting a saved filter and saves the deletion at once', async () => {
    const { onFiltersChange } = renderBar({ customFilters: [URGENT], activeCustomFilterIds: ['urgent'] });
    fireEvent.click(screen.getByRole('button', { name: /^Filters/ }));

    fireEvent.click(await screen.findByRole('button', { name: 'Delete Urgent' }));
    const confirm = screen.getByText('Delete “Urgent”? This can’t be undone.').closest('li');
    if (!confirm) throw new Error('confirmation row not rendered');
    expect(onFiltersChange).not.toHaveBeenCalled();
    expect(within(confirm).getByRole('button', { name: 'Cancel' })).toHaveFocus();
    expect(within(confirm).getByRole('button', { name: 'Delete' })).toHaveAttribute('data-agent-confirm');

    fireEvent.click(within(confirm).getByRole('button', { name: 'Delete' }));
    expect(onFiltersChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ customFilters: [], activeCustomFilterIds: [] })
    );
  });

  it('returns focus to the delete control on cancel', async () => {
    const { onFiltersChange } = renderBar({ customFilters: [URGENT] });
    fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Delete Urgent' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('button', { name: 'Delete Urgent' })).toHaveFocus();
    expect(onFiltersChange).not.toHaveBeenCalled();
  });

  it('opens saved nested dates in the host locale and focuses the name on edit', async () => {
    const dated = { ...URGENT, groups: [{
      id: 'g', rules: [], logic: [], groups: [{
        id: 'nested', logic: [],
        rules: [{ id: 'r', field: 'published', condition: 'between', value: ['2026-02-12', '2026-02-15'] }],
      }],
    }] };
    render(<FiltersBar locale={tr} config={{ fields: FIELDS, defaultFilters: DEFAULTS,
      initialFilters: { customFilters: [dated] } }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Edit Urgent' }));
    expect(screen.getByRole('textbox', { name: 'Filter Name' })).toHaveFocus();
    expect(screen.getByText(/Şub.*Şub/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeEnabled();
  });

  it('creates and applies a named filter after its last rule is complete', async () => {
    const { onFiltersChange } = renderBar();
    fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
    const name = await screen.findByRole('textbox', { name: 'Filter Name' });
    fireEvent.input(name, { target: { value: '  Headlines  ' } });
    fireEvent.click(screen.getByRole('combobox', { name: 'Select field' }));
    fireEvent.click(await screen.findByRole('option', { name: 'Title' }));
    const create = screen.getByRole('button', { name: 'Create Filter' });
    expect(create).toBeDisabled();
    fireEvent.input(screen.getByRole('textbox', { name: 'Value' }), { target: { value: 'news' } });
    fireEvent.click(create);
    const state = onFiltersChange.mock.calls[0][0] as FilterState;
    const saved = state.customFilters?.[0];
    expect(saved?.id).toMatch(/^filter-.+/);
    expect(saved?.name).toBe('Headlines');
    expect(state.activeCustomFilterIds).toEqual([saved?.id]);
    expect(name).toHaveValue('');
  });

  it('does not offer rule-only fields as bar items', async () => {
    const ruleOnly: AppFieldDefinition = { id: 'qty', name: 'Quantity', type: 'number', allowedFilterTypes: [] };
    render(<FiltersBar config={{ fields: [...FIELDS, ruleOnly], defaultFilters: DEFAULTS }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit filter bar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add filter' }));
    fireEvent.click(await screen.findByRole('combobox', { name: 'Field' }));
    expect(await screen.findByRole('option', { name: 'Priority' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Quantity' })).toBeNull();
  });

  it('adds a filter from the add filter drawer with localized hints', async () => {
    const { baseElement } = renderBar();
    fireEvent.click(screen.getByRole('button', { name: 'Edit filter bar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add filter' }));

    fireEvent.click(await screen.findByRole('combobox', { name: 'Field' }));
    fireEvent.click(await screen.findByRole('option', { name: 'Priority' }));
    expect(screen.getByText('Available types: Single select, Multi select, and Pill')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('combobox', { name: 'Filter Type' }));
    fireEvent.click(await screen.findByRole('option', { name: 'Multi select' }));
    expect(screen.getByText('Leave empty to use “Priority”')).toBeInTheDocument();
    await act(() => expectNoSeriousViolations(baseElement));

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Add Filter' }));
      await Promise.resolve();
    });
    expect(screen.getByRole('button', { name: 'Move filter: Priority' })).toBeInTheDocument();
  });
});
