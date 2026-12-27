import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'bun:test';
import { FiltersBar } from '../src/FiltersBar';
import type { AppFieldDefinition, DefaultFilterConfig } from '../src/types';

const FIELDS: AppFieldDefinition[] = [
  { id: 'title', name: 'Title', type: 'text', allowedFilterTypes: ['search'] },
  { id: 'channel', name: 'Channel', type: 'select', allowedFilterTypes: ['select'], options: ['web', 'print'] },
  { id: 'status', name: 'Status', type: 'select', allowedFilterTypes: ['select'], options: ['draft', 'live'] },
];
const FILTERS: DefaultFilterConfig[] = [
  { fieldId: 'title', filterType: 'search', order: 1 },
  { fieldId: 'channel', filterType: 'select', order: 2 },
  { fieldId: 'status', filterType: 'select', order: 3 },
];

/** A reorder reports its steps once a frame. */
const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 40));
const grips = () => screen.queryAllByRole('button', { name: /^Move filter: / }).map((grip) => grip.getAttribute('aria-label'));
const grip = (name: string) => screen.getByRole('button', { name: `Move filter: ${name}` });

function renderBar() {
  render(<FiltersBar config={{ fields: FIELDS, defaultFilters: FILTERS }} />);
  fireEvent.click(screen.getByRole('button', { name: 'Edit filter bar' }));
}

describe('FiltersBar reorder', () => {
  it('shows grips only in edit mode', () => {
    render(<FiltersBar config={{ fields: FIELDS, defaultFilters: FILTERS }} />);
    expect(grips()).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: 'Edit filter bar' }));
    expect(grips()).toEqual(['Move filter: Title', 'Move filter: Channel', 'Move filter: Status']);
  });

  it('moves a filter along the bar with the keyboard', async () => {
    renderBar();
    act(() => grip('Title').focus());

    fireEvent.keyDown(grip('Title'), { key: ' ' });
    expect(grip('Title')).toHaveAttribute('aria-pressed', 'true');
    fireEvent.keyDown(grip('Title'), { key: 'ArrowRight' });
    fireEvent.keyDown(grip('Title'), { key: 'ArrowRight' });
    fireEvent.keyDown(grip('Title'), { key: ' ' });
    await act(settle);

    expect(grips()).toEqual(['Move filter: Channel', 'Move filter: Status', 'Move filter: Title']);
    expect(grip('Title')).toHaveFocus();
  });

  it('puts a filter back on Escape', async () => {
    renderBar();

    fireEvent.keyDown(grip('Status'), { key: ' ' });
    fireEvent.keyDown(grip('Status'), { key: 'Home' });
    fireEvent.keyDown(grip('Status'), { key: 'Escape' });
    await act(settle);

    expect(grips()).toEqual(['Move filter: Title', 'Move filter: Channel', 'Move filter: Status']);
  });
});
