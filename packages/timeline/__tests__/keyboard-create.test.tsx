import { settle } from '@ui-sdk/core/testing';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'bun:test';
import { Timeline } from '../src/Timeline';
import { addUtcDays, startOfUtcDay } from '../src/math';
import type { TimelineFormatters, TimelineLabels } from '../src/types';

const TODAY = startOfUtcDay(new Date(Date.UTC(2026, 11, 3)));
const LABELS: TimelineLabels = {
  prev: 'Previous',
  next: 'Next',
  today: 'Today',
  columnHeader: 'Person',
  createSpan: 'New leave',
  createSpanHint: 'Arrow keys pick the days',
};
const FORMATTERS: TimelineFormatters = {
  formatDay: (date) => String(date.getUTCDate()),
  formatMonth: (date) => String(date.getUTCMonth() + 1),
  formatRange: (start, end) => `${start.toISOString().slice(0, 10)}..${end.toISOString().slice(0, 10)}`,
};

function renderTimeline(rtl = false) {
  const onCreateSpan = vi.fn();
  render(
    <Timeline
      rows={[{ id: 'ana', kind: 'item', label: 'Ana' }]}
      bars={[]}
      windowStart={addUtcDays(TODAY, -3)}
      windowEnd={addUtcDays(TODAY, 18)}
      today={TODAY}
      labels={LABELS}
      formatters={FORMATTERS}
      rtl={rtl}
      canCreate
      onWindowChange={vi.fn()}
      onCreateSpan={onCreateSpan}
    />,
  );
  return { onCreateSpan, row: screen.getByRole('button', { name: 'New leave: Ana' }) };
}

afterEach(cleanup);

describe('Timeline keyboard creation', () => {
  it('starts on today, extends with the arrow keys and creates on the second press', async () => {
    const { onCreateSpan, row } = renderTimeline();
    fireEvent.click(row);
    expect(row).toHaveAttribute('aria-pressed', 'true');
    fireEvent.keyDown(row, { key: 'ArrowRight' });
    fireEvent.keyDown(row, { key: 'ArrowRight', shiftKey: true });
    expect(screen.getByRole('status')).toHaveTextContent('2026-12-03..2026-12-11');
    fireEvent.click(row);
    expect(onCreateSpan).toHaveBeenCalledWith('ana', TODAY, addUtcDays(TODAY, 9));
    await act(settle);
  });

  it('mirrors the arrow keys when time runs right to left', async () => {
    const { onCreateSpan, row } = renderTimeline(true);
    fireEvent.click(row);
    fireEvent.keyDown(row, { key: 'ArrowLeft' });
    fireEvent.click(row);
    expect(onCreateSpan).toHaveBeenCalledWith('ana', TODAY, addUtcDays(TODAY, 2));
    await act(settle);
  });

  it('cancels on Escape', async () => {
    const { onCreateSpan, row } = renderTimeline();
    fireEvent.click(row);
    fireEvent.keyDown(row, { key: 'Escape' });
    expect(row).toHaveAttribute('aria-pressed', 'false');
    expect(onCreateSpan).not.toHaveBeenCalled();
    await act(settle);
  });

  it('names the create button from row.name when label is a React node', async () => {
    render(
      <Timeline
        rows={[{ id: 'ana', kind: 'item', name: 'Ana Diaz', label: <span>Ana Diaz</span> }]}
        bars={[]}
        windowStart={addUtcDays(TODAY, -3)}
        windowEnd={addUtcDays(TODAY, 18)}
        today={TODAY}
        labels={LABELS}
        formatters={FORMATTERS}
        canCreate
        onWindowChange={vi.fn()}
        onCreateSpan={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: 'New leave: Ana Diaz' })).toBeInTheDocument();
    await act(settle);
  });

  it('hides the toolbar when slots.toolbar is false', async () => {
    render(
      <Timeline
        rows={[{ id: 'ana', kind: 'item', label: 'Ana' }]}
        bars={[]}
        windowStart={addUtcDays(TODAY, -3)}
        windowEnd={addUtcDays(TODAY, 18)}
        today={TODAY}
        labels={LABELS}
        formatters={FORMATTERS}
        slots={{ toolbar: false }}
        onWindowChange={vi.fn()}
      />,
    );
    expect(screen.queryByRole('button', { name: 'Today' })).not.toBeInTheDocument();
    await act(settle);
  });
});
