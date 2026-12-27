import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'bun:test';
import { FiltersBar } from '../src/FiltersBar';
import type { AppFieldDefinition, DefaultFilterConfig, FilterState } from '../src/types';

afterEach(() => {
  cleanup();
});

const FlagIcon = ({ className }: { className?: string }) => <svg data-testid="priority-icon" className={className} />;

const FIELDS: AppFieldDefinition[] = [
  { id: 'channel', name: 'Channel', type: 'select', allowedFilterTypes: ['select'], options: ['web', 'print'] },
  {
    id: 'priority',
    name: 'Priority',
    type: 'select',
    allowedFilterTypes: ['multiSelect'],
    options: ['urgent', 'low'],
    metadata: { icon: FlagIcon, optionColors: { urgent: 'bg-red-500' } },
  },
];

function renderBar(defaultFilters: DefaultFilterConfig[], onFiltersChange?: (filters: FilterState) => void) {
  render(<FiltersBar config={{ fields: FIELDS, defaultFilters, onFiltersChange }} />);
}

describe('FiltersBar select items', () => {
  it('renders `select` as a pill trigger that clears back to nothing selected', async () => {
    const onFiltersChange = vi.fn();
    renderBar([{ fieldId: 'channel', filterType: 'select', order: 0 }], onFiltersChange);

    const trigger = screen.getByRole('combobox', { name: 'Channel' });
    expect(trigger).toHaveAttribute('data-variant', 'pill');

    fireEvent.click(trigger);
    fireEvent.click(await screen.findByRole('option', { name: 'Web' }));
    expect(onFiltersChange).toHaveBeenLastCalledWith(expect.objectContaining({ channel: 'web' }));

    fireEvent.click(screen.getByRole('button', { name: 'Clear filter' }));
    expect(onFiltersChange).toHaveBeenLastCalledWith(expect.objectContaining({ channel: undefined }));
  });

  it('renders `multiSelect` with the field icon and colour dots from metadata', async () => {
    renderBar([{ fieldId: 'priority', filterType: 'multiSelect', order: 0 }]);

    expect(screen.getByTestId('priority-icon')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Show options' }));
    const urgent = await screen.findByRole('option', { name: /Urgent/ });
    expect(urgent.querySelector('.bg-red-500')).not.toBeNull();
    expect(screen.getByRole('option', { name: /Low/ }).querySelector('.rounded-full')).toBeNull();
  });
});
