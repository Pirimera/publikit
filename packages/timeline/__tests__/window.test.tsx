import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { settle } from '@ui-sdk/core/testing';
import { afterEach, expect, it, vi } from 'bun:test';
import { createRef } from 'react';
import { Timeline, type TimelineHandle, type TimelineProps } from '../src/Timeline';
import { createTimelineFormatters } from '../src/formatters';
import { addUtcDays } from '../src/math';

const day = (offset: number) => addUtcDays(new Date('2026-03-08T00:00:00Z'), offset);
const rows = Array.from({ length: 60 }, (_, i) => ({ id: String(i), label: String(i), kind: 'item' as const }));
const props: TimelineProps = {
  rows: rows.slice(0, 1),
  bars: [],
  labels: { prev: 'Prev', next: 'Next', today: 'Today', columnHeader: 'Name', createSpan: 'New' },
  formatters: createTimelineFormatters('en-US'),
  today: day(0), windowStart: day(-6), windowEnd: day(10),
  canCreate: true, onCreateSpan: vi.fn(), onWindowChange: vi.fn(),
};

afterEach(cleanup);

it('formats the UTC day even when the browser is west of Greenwich', () => {
  expect(props.formatters.formatDay(day(0))).toBe('8');
  expect(props.formatters.formatRange(day(0), day(1))).toBe('Mar 8, 2026 – Mar 9, 2026');
  expect(createTimelineFormatters('ar-SA').formatMonth(day(0))).toContain('مارس');
});

for (const [name, patch] of Object.entries({
  shorter: { windowEnd: day(-5) },
  shifted: { windowStart: day(-5), windowEnd: day(11) },
  disabled: { canCreate: false },
  removed: { rows: rows.slice(1, 2) },
})) {
  it(`discards keyboard creation when the context changes (${name})`, async () => {
    const view = render(<Timeline {...props} />);
    const button = screen.getByRole('button', { name: 'New: 0' });
    fireEvent.click(button);
    fireEvent.keyDown(button, { key: 'ArrowRight', shiftKey: true });
    view.rerender(<Timeline {...props} {...patch} />);
    view.rerender(<Timeline {...props} />);
    expect(screen.getByRole('button', { name: 'New: 0' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(props.onCreateSpan).not.toHaveBeenCalled();
    await act(settle);
  });
}

it('uses the empty state for invalid or reversed windows and recovers', async () => {
  const view = render(<Timeline {...props} windowEnd={new Date(NaN)} emptyState="Empty" rtl />);
  expect(screen.getByText('Empty').closest('[dir]')).toHaveAttribute('dir', 'rtl');
  view.rerender(<Timeline {...props} windowEnd={day(-7)} emptyState="Empty" />);
  expect(screen.getByText('Empty')).toBeInTheDocument();
  view.rerender(<Timeline {...props} />);
  await act(settle);
  expect(screen.getByRole('button', { name: 'New: 0' })).toBeInTheDocument();
});

it('keeps today inside a one-day window across the daylight saving boundary', async () => {
  const change = vi.fn();
  render(<Timeline {...props} windowStart={day(-1)} windowEnd={day(0)} onWindowChange={change} />);
  await act(settle);
  fireEvent.click(screen.getByRole('button', { name: 'Today' }));
  expect(change).toHaveBeenCalledExactlyOnceWith({ start: day(0), end: day(1) });
});

const bars = [0, 59].map((index) => ({
  id: String(index), rowId: String(index), span: { start: day(5), end: day(6) }, label: 'Item ' + index,
}));

it('keeps focus reachable when there are empty virtual pages between bars', async () => {
  render(<Timeline {...props} rows={rows} bars={bars} canCreate={false} onBarClick={vi.fn()} />);
  await act(settle);
  const first = screen.getByRole('button', { name: 'Item 0' });
  const viewport = first.closest('[data-slot="scroll-area-viewport"]') as HTMLElement;
  viewport.scrollTo = vi.fn((options: ScrollToOptions) => {
    viewport.scrollTop = options.top ?? 0;
    fireEvent.scroll(viewport);
  }) as typeof viewport.scrollTo;
  fireEvent.keyDown(first, { key: 'ArrowDown' });
  await act(settle);
  expect(screen.getByRole('button', { name: 'Item 59' })).toHaveFocus();
  viewport.scrollTop = 0;
  fireEvent.scroll(viewport);
  expect(screen.getByRole('button', { name: 'Item 0' })).toHaveAttribute('tabindex', '0');
});

it('scrolls dates and bars toward negative offsets in RTL without moving the page', async () => {
  const ref = createRef<TimelineHandle>();
  render(<Timeline {...props} ref={ref} rtl bars={bars} />);
  await act(settle);
  const viewport = document.querySelector('[data-slot="scroll-area-viewport"]') as HTMLElement;
  const scrollTo = vi.fn();
  viewport.scrollTo = scrollTo;
  viewport.scrollTop = 50;
  ref.current?.scrollToDate(day(5), { behavior: 'instant' });
  expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 50, behavior: 'instant' }));
  ref.current?.scrollToBar('0');
  expect(scrollTo.mock.calls[0][0].left).toBeLessThan(0);
  expect(scrollTo.mock.calls[1][0].left).toEqual(scrollTo.mock.calls[0][0].left);
});

it('allows focus navigation while vertical arrows can also move rows', async () => {
  const change = vi.fn();
  render(<Timeline {...props} rows={[rows[0], rows[59]]} bars={bars} canDrag canMoveRows onReschedule={change} />);
  await act(settle);
  fireEvent.keyDown(screen.getByRole('button', { name: 'Item 0' }), { key: 'ArrowDown', shiftKey: true });
  await act(settle);
  expect(screen.getByRole('button', { name: 'Item 59' })).toHaveFocus();
  expect(change).not.toHaveBeenCalled();
});
it('routes dependencies from the right lane with marker ids scoped to each chart', async () => {
  const entries = [
    { ...bars[0], id: 'long', span: { start: day(0), end: day(4) } },
    { ...bars[0], id: 'short', span: { start: day(1), end: day(2) } },
    { ...bars[1], id: 'next', span: { start: day(5), end: day(6) } },
  ];
  const chart = (
    <Timeline {...props} bars={entries} rows={[rows[0], rows[59]]}
      edges={[{ id: 'edge', fromId: 'short', toId: 'next' }]} />
  );
  render(<>{chart}{chart}</>);
  await act(settle);
  const paths = document.querySelectorAll('path[marker-end]');
  expect(paths).toHaveLength(2);
  expect(paths[0].getAttribute('marker-end')).not.toBe(paths[1].getAttribute('marker-end'));
  expect(paths[0].getAttribute('d')).toBe('M 224 42 H 234 V 74 H 308');
});

it('describes the inclusive range and keeps a bar focused after a synchronous failure', async () => {
  const fail = vi.fn(() => { throw new Error('offline'); });
  render(<Timeline {...props} bars={bars} canDrag onReschedule={fail} />);
  await act(settle);
  const bar = screen.getByRole('button', { name: 'Item 0' });
  expect(bar).toHaveAccessibleDescription('Mar 13, 2026 – Mar 13, 2026');
  act(() => bar.focus());
  fireEvent.keyDown(bar, { key: 'ArrowRight' });
  await act(settle);
  expect(fail).toHaveBeenCalledExactlyOnceWith('0', day(6), day(6));
  expect(bar).toHaveFocus();
  expect(bar).toHaveAccessibleDescription('Mar 13, 2026 – Mar 13, 2026');
});
