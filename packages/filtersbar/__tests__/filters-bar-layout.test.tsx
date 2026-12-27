import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'bun:test';
import { FiltersBar } from '../src/FiltersBar';
import type { AppFieldDefinition, DefaultFilterConfig } from '../src/types';

afterEach(() => {
  cleanup();
});

const FIELDS: AppFieldDefinition[] = [
  { id: 'title', name: 'Title', type: 'text', allowedFilterTypes: ['search'] },
  { id: 'channel', name: 'Channel', type: 'select', allowedFilterTypes: ['select'], options: ['web', 'print'] },
];
const DEFAULTS: DefaultFilterConfig[] = [
  { fieldId: 'title', filterType: 'search', order: 0 },
  { fieldId: 'channel', filterType: 'select', visibleOptions: ['web'], order: 1 },
];

const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 40));
const grips = () => screen.queryAllByRole('button', { name: /^Move filter: / }).map((grip) => grip.getAttribute('aria-label'));

describe('FiltersBar layout', () => {
  it('starts from a saved layout instead of the defaults', () => {
    render(
      <FiltersBar
        config={{ fields: FIELDS, defaultFilters: DEFAULTS, initialLayout: [{ fieldId: 'channel', filterType: 'select', order: 0 }] }}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Edit filter bar' }));
    expect(grips()).toEqual(['Move filter: Channel']);
  });

  it('reports the layout after a move and offers Done to leave edit mode', async () => {
    const onLayoutChange = vi.fn();
    render(<FiltersBar config={{ fields: FIELDS, defaultFilters: DEFAULTS, onLayoutChange }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit filter bar' }));

    const grip = screen.getByRole('button', { name: 'Move filter: Title' });
    act(() => grip.focus());
    fireEvent.keyDown(grip, { key: ' ' });
    fireEvent.keyDown(grip, { key: 'ArrowRight' });
    fireEvent.keyDown(grip, { key: ' ' });
    await act(settle);

    expect(onLayoutChange).toHaveBeenLastCalledWith([
      { fieldId: 'channel', filterType: 'select', order: 0, visibleOptions: ['web'] },
      { fieldId: 'title', filterType: 'search', order: 1 },
    ]);

    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.getByRole('button', { name: 'Edit filter bar' })).toBeInTheDocument();
  });
});
