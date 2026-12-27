import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { settle } from '@ui-sdk/core/testing';
import { afterEach, describe, expect, it, vi } from 'bun:test';
import { Timeline } from '../src/Timeline';
import { DEFAULT_DAY_WIDTH } from '../src/layout';
import { addUtcDays, startOfUtcDay } from '../src/math';
import type { TimelineFormatters, TimelineLabels } from '../src/types';

const TODAY = startOfUtcDay(new Date(Date.UTC(2026, 11, 3)));
const WINDOW_START = addUtcDays(TODAY, -3);
const WINDOW_END = addUtcDays(TODAY, 18);
const DAY_COUNT = 21;
const LABELS: TimelineLabels = {
  prev: 'Previous',
  next: 'Next',
  today: 'Today',
  columnHeader: 'Task',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
};
const FORMATTERS: TimelineFormatters = {
  formatDay: (date) => String(date.getUTCDate()),
  formatMonth: (date) => String(date.getUTCMonth() + 1),
  formatRange: (start, end) => `${start.toISOString().slice(0, 10)}..${end.toISOString().slice(0, 10)}`,
};

afterEach(cleanup);

describe('Timeline zoom', () => {
  it('steps scale with toolbar buttons and reports onScaleChange', async () => {
    const onScaleChange = vi.fn();
    render(
      <Timeline
        rows={[{ id: 'row-a', kind: 'item', label: 'a' }]}
        bars={[]}
        windowStart={WINDOW_START}
        windowEnd={WINDOW_END}
        today={TODAY}
        labels={LABELS}
        formatters={FORMATTERS}
        scale="week"
        onScaleChange={onScaleChange}
        onWindowChange={vi.fn()}
      />,
    );
    await act(settle);

    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(onScaleChange).toHaveBeenCalledExactlyOnceWith('day');
    expect(screen.getByRole('button', { name: 'Zoom in' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }));
    expect(onScaleChange).toHaveBeenLastCalledWith('week');
  });

  it('widens the chart when zooming in without a host scale handler', async () => {
    render(
      <Timeline
        rows={[{ id: 'row-a', kind: 'item', label: 'a' }]}
        bars={[{
          id: 'task',
          rowId: 'row-a',
          span: { start: addUtcDays(TODAY, 2), end: addUtcDays(TODAY, 5) },
          label: 'task',
        }]}
        windowStart={WINDOW_START}
        windowEnd={WINDOW_END}
        today={TODAY}
        labels={LABELS}
        formatters={FORMATTERS}
        scale="week"
        onWindowChange={vi.fn()}
      />,
    );
    await act(settle);

    const chart = document.querySelector('[data-slot="timeline-chart"]') as HTMLElement | null;
    expect(chart?.style.width).toBe(`${DAY_COUNT * DEFAULT_DAY_WIDTH.week}px`);

    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    await act(settle);

    expect(chart?.style.width).toBe(`${DAY_COUNT * DEFAULT_DAY_WIDTH.day}px`);
    expect(screen.getByRole('button', { name: 'Zoom out' })).not.toBeDisabled();
    expect(screen.getByRole('button', { name: 'Zoom in' })).toBeDisabled();
  });
});
