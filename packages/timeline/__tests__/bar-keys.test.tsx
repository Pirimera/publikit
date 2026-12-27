import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { settle } from '@ui-sdk/core/testing';
import { afterEach, describe, expect, it, vi } from 'bun:test';
import { Timeline } from '../src/Timeline';
import { addUtcDays, startOfUtcDay } from '../src/math';
import type { TimelineBar, TimelineFormatters, TimelineLabels } from '../src/types';

const TODAY = startOfUtcDay(new Date(Date.UTC(2026, 11, 3)));
const LABELS: TimelineLabels = { prev: 'Previous', next: 'Next', today: 'Today', columnHeader: 'Task' };
const FORMATTERS: TimelineFormatters = {
  formatDay: (date) => String(date.getUTCDate()),
  formatMonth: (date) => String(date.getUTCMonth() + 1),
  formatRange: (start, end) => `${start.toISOString().slice(0, 10)}..${end.toISOString().slice(0, 10)}`,
};

/** A bar on days `from`..`to` (inclusive) counted from today. */
function bar(id: string, from: number, to: number, extra: Partial<TimelineBar> = {}): TimelineBar {
  return {
    id,
    rowId: `row-${id}`,
    span: { start: addUtcDays(TODAY, from), end: addUtcDays(TODAY, to + 1) },
    label: id,
    ...extra,
  };
}

async function renderTimeline(bars: TimelineBar[], rtl = false) {
  const onReschedule = vi.fn();
  const onBarClick = vi.fn();
  render(
    <Timeline
      rows={bars.map((entry) => ({ id: entry.rowId, kind: 'item' as const, label: entry.label }))}
      bars={bars}
      windowStart={addUtcDays(TODAY, -3)}
      windowEnd={addUtcDays(TODAY, 18)}
      today={TODAY}
      labels={LABELS}
      formatters={FORMATTERS}
      rtl={rtl}
      canDrag
      onWindowChange={vi.fn()}
      onBarClick={onBarClick}
      onReschedule={onReschedule}
    />,
  );
  await act(settle);
  return { onReschedule, onBarClick };
}

async function press(name: string, init: KeyboardEventInit) {
  fireEvent.keyDown(screen.getByRole('button', { name }), init);
  await act(settle);
}

afterEach(cleanup);

describe('Timeline bar keys', () => {
  it('moves a bar a day with an arrow key and says its new days', async () => {
    const { onReschedule } = await renderTimeline([bar('layout', 2, 4)]);
    await press('layout', { key: 'ArrowRight' });
    expect(onReschedule).toHaveBeenCalledExactlyOnceWith('layout', addUtcDays(TODAY, 3), addUtcDays(TODAY, 5));
    await waitFor(() =>
      expect(document.querySelector('[data-ui-sdk-announcer]')).toHaveTextContent('layout, 2026-12-06..2026-12-08.'),
    );
  });

  it('moves only the end with Shift', async () => {
    const { onReschedule } = await renderTimeline([bar('layout', 2, 4)]);
    await press('layout', { key: 'ArrowLeft', shiftKey: true });
    expect(onReschedule).toHaveBeenCalledExactlyOnceWith('layout', addUtcDays(TODAY, 2), addUtcDays(TODAY, 3));
  });

  it('mirrors the arrow keys when time runs right to left', async () => {
    const { onReschedule } = await renderTimeline([bar('layout', 2, 4)], true);
    await press('layout', { key: 'ArrowLeft' });
    expect(onReschedule).toHaveBeenCalledExactlyOnceWith('layout', addUtcDays(TODAY, 3), addUtcDays(TODAY, 5));
  });

  it('keeps the days the window hides when a cut bar moves', async () => {
    const { onReschedule } = await renderTimeline([bar('research', -10, 1)]);
    await press('research', { key: 'ArrowRight' });
    expect(onReschedule).toHaveBeenCalledExactlyOnceWith('research', addUtcDays(TODAY, -9), addUtcDays(TODAY, 2));
    await waitFor(() =>
      expect(document.querySelector('[data-ui-sdk-announcer]')).toHaveTextContent('research, 2026-11-24..2026-12-05.'),
    );
  });

  it('leaves a locked bar, and ignores Delete and the keys across rows by default', async () => {
    const { onReschedule } = await renderTimeline([bar('release', 2, 2, { draggable: false }), bar('layout', 5, 6)]);
    await press('release', { key: 'ArrowRight' });
    await press('layout', { key: 'Delete' });
    await press('layout', { key: 'ArrowUp' });
    expect(onReschedule).not.toHaveBeenCalled();
  });

  it('moves a bar to another row when canMoveRows is on', async () => {
    const onReschedule = vi.fn();
    render(
      <Timeline
        rows={[
          { id: 'row-a', kind: 'item', label: 'a' },
          { id: 'row-b', kind: 'item', label: 'b' },
        ]}
        bars={[
          { ...bar('task', 2, 4), rowId: 'row-a', label: 'task' },
        ]}
        windowStart={addUtcDays(TODAY, -3)}
        windowEnd={addUtcDays(TODAY, 18)}
        today={TODAY}
        labels={LABELS}
        formatters={FORMATTERS}
        canDrag
        canMoveRows
        onWindowChange={vi.fn()}
        onReschedule={onReschedule}
      />,
    );
    await act(settle);
    fireEvent.keyDown(screen.getByRole('button', { name: 'task' }), { key: 'ArrowDown' });
    await act(settle);
    expect(onReschedule).toHaveBeenCalledExactlyOnceWith(
      'task',
      addUtcDays(TODAY, 2),
      addUtcDays(TODAY, 4),
      { rowId: 'row-b' },
    );
  });

  it('moves focus to the next bar with ArrowDown when canMoveRows is off', async () => {
    await renderTimeline([
      { ...bar('first', 2, 3), rowId: 'row-a', label: 'first' },
      { ...bar('second', 5, 6), rowId: 'row-b', label: 'second' },
    ]);
    const first = screen.getByRole('button', { name: 'first' });
    const second = screen.getByRole('button', { name: 'second' });
    expect(first).toHaveAttribute('tabindex', '0');
    expect(second).toHaveAttribute('tabindex', '-1');
    act(() => first.focus());
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    await act(settle);
    expect(second).toHaveFocus();
    expect(second).toHaveAttribute('tabindex', '0');
    expect(first).toHaveAttribute('tabindex', '-1');
  });

  it('opens a bar on click', async () => {
    const { onBarClick } = await renderTimeline([bar('layout', 2, 4)]);
    fireEvent.click(screen.getByRole('button', { name: 'layout' }));
    expect(onBarClick).toHaveBeenCalledExactlyOnceWith('layout');
  });

  it('clears a stuck draft when onReschedule rejects', async () => {
    const onReschedule = vi.fn().mockRejectedValue(new Error('save failed'));
    render(
      <Timeline
        rows={[{ id: 'row-layout', kind: 'item', label: 'layout' }]}
        bars={[bar('layout', 2, 4)]}
        windowStart={addUtcDays(TODAY, -3)}
        windowEnd={addUtcDays(TODAY, 18)}
        today={TODAY}
        labels={LABELS}
        formatters={FORMATTERS}
        canDrag
        onWindowChange={vi.fn()}
        onReschedule={onReschedule}
      />,
    );
    await act(settle);
    act(() => screen.getByRole('button', { name: 'layout' }).focus());
    await press('layout', { key: 'ArrowRight' });
    await waitFor(() => expect(onReschedule).toHaveBeenCalled());
    expect(screen.getByRole('button', { name: 'layout' })).toHaveFocus();
    // The chart keeps focus after rejection and the second move still reaches the host.
    fireEvent.keyDown(screen.getByRole('button', { name: 'layout' }), { key: 'ArrowRight' });
    await act(settle);
    await waitFor(() => expect(onReschedule).toHaveBeenCalledTimes(2));
  });
});
describe('Windowed bar editing', () => {
  it('skips off-window bars when choosing and advancing the tab stop', async () => {
    await renderTimeline([bar('past', -9, -8), bar('here', 0, 1), bar('future', 18, 20), bar('last', 3, 4)]);
    expect(screen.getByRole('button', { name: 'here' })).toHaveAttribute('tabindex', '0');
    await press('here', { key: 'ArrowDown' });
    expect(screen.getByRole('button', { name: 'last' })).toHaveFocus();
  });

  it('does not place an earlier milestone at the clipped edge', async () => {
    await renderTimeline([bar('past', -9, 0, { kind: 'milestone' })]);
    expect(screen.queryByText('past', { selector: '.sr-only' })).toBeNull();
    expect(document.querySelector('[data-kind="milestone"]')).toBeNull();
  });

  for (const rtl of [false, true]) {
    it(`changes the start only with Ctrl+Shift in ${rtl ? 'RTL' : 'LTR'}`, async () => {
      const { onReschedule } = await renderTimeline([bar('task', 1, 4)], rtl);
      await press('task', { key: rtl ? 'ArrowLeft' : 'ArrowRight', ctrlKey: true, shiftKey: true });
      expect(onReschedule).toHaveBeenCalledExactlyOnceWith('task', addUtcDays(TODAY, 2), addUtcDays(TODAY, 4));
    });
  }

  it('keeps hidden ends locked for keyboard resizing too', async () => {
    const { onReschedule } = await renderTimeline([bar('task', 1, 20), bar('early', -6, 2)]);
    await press('task', { key: 'ArrowLeft', shiftKey: true });
    await press('early', { key: 'ArrowRight', ctrlKey: true, shiftKey: true });
    expect(onReschedule).not.toHaveBeenCalled();
  });
});
