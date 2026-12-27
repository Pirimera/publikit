import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { settle } from '@ui-sdk/core/testing';
import { VirtualList } from './virtual-list';

const VIEWPORT = 200;

// jsdom lays nothing out: give every element the scroller's height.
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(VIEWPORT);
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(VIEWPORT);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const rows = () => screen.queryAllByTestId('row').map((row) => row.textContent);

function List({ count }: { count: number }) {
  return (
    <div style={{ height: VIEWPORT }}>
      <VirtualList count={count} estimateSize={40} gapPx={0} overscan={1}>
        {(index) => <div data-testid="row">Satır {index}</div>}
      </VirtualList>
    </div>
  );
}

function must<T>(value: T | null | undefined): T {
  if (value == null) throw new Error('Element not found');
  return value;
}
const box = () => must(document.querySelector('[data-index]')?.parentElement);
const scroller = () => must(document.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]'));
const rowAt = (index: number) => document.querySelector<HTMLElement>(`[data-index="${index}"]`);

describe('VirtualList', () => {
  it('renders only the rows in view and sizes the box for all of them', async () => {
    render(<List count={1000} />);
    await act(settle);

    expect(rows()).toEqual(['Satır 0', 'Satır 1', 'Satır 2', 'Satır 3', 'Satır 4', 'Satır 5']);
    expect(box()).toHaveStyle({ height: '40000px' });
    expect(rowAt(3)).toHaveStyle({ transform: 'translateY(120px)' });
  });

  it('follows the scroller', async () => {
    render(<List count={1000} />);
    await act(settle);

    scroller().scrollTop = 4000;
    fireEvent.scroll(scroller());
    await act(settle);

    expect(rows()).toContain('Satır 100');
    expect(rows()).not.toContain('Satır 0');
    expect(rowAt(100)).toHaveAttribute('aria-posinset', '101');
    expect(rowAt(100)).toHaveAttribute('aria-setsize', '1000');
    expect(rowAt(100)).toHaveStyle({ transform: 'translateY(4000px)' });
  });

  it('grows with the row count without losing its place', async () => {
    const { rerender } = render(<List count={3} />);
    await act(settle);
    expect(rows()).toEqual(['Satır 0', 'Satır 1', 'Satır 2']);
    expect(box()).toHaveStyle({ height: '120px' });

    rerender(<List count={50} />);
    await act(settle);
    expect(rows()).toHaveLength(6);
    expect(box()).toHaveStyle({ height: '2000px' });
  });

  it('renders no rows for an empty list', async () => {
    render(<List count={0} />);
    await act(settle);
    expect(rows()).toEqual([]);
  });

  it('never asks for a row past a count that just shrank', async () => {
    const asked: number[] = [];
    const ui = (count: number) => (
      <div style={{ height: VIEWPORT }}>
        <VirtualList count={count} estimateSize={40} gapPx={0} overscan={1}>
          {(index) => {
            asked.push(index);
            return <div data-testid="row">Satır {index}</div>;
          }}
        </VirtualList>
      </div>
    );
    const { rerender } = render(ui(6));
    await act(settle);
    asked.length = 0;

    rerender(ui(3));
    await act(settle);

    expect(Math.max(...asked)).toBe(2);
    expect(rows()).toEqual(['Satır 0', 'Satır 1', 'Satır 2']);
  });

  it('resizes the box when the count changes out of view', async () => {
    const { rerender } = render(<List count={1000} />);
    await act(settle);
    rerender(<List count={2000} />);
    await act(settle);
    expect(box()).toHaveStyle({ height: '80000px' });
  });

  it('uses the requested space between rows, including after a live change, with no trailing gap', async () => {
    const list = (gapPx: number) => (
      <VirtualList count={3} estimateSize={40} gapPx={gapPx}>
        {index => <div>{index}</div>}
      </VirtualList>
    );
    const { rerender } = render(list(20));
    await act(settle);
    expect(rowAt(0)?.firstElementChild).toHaveStyle({ paddingBottom: '20px' });
    expect(rowAt(2)?.firstElementChild).toHaveStyle({ paddingBottom: '0px' });
    expect(box()).toHaveStyle({ height: '160px' });
    rerender(list(0));
    await act(settle);
    expect(rowAt(0)?.firstElementChild).toHaveStyle({ paddingBottom: '0px' });
    expect(box()).toHaveStyle({ height: '120px' });
  });

  it('keeps the focused control mounted when scrolled away, then releases it on blur', async () => {
    render(
      <VirtualList count={1000} estimateSize={40} gapPx={0} overscan={1}>
        {index => <button>{index}</button>}
      </VirtualList>,
    );
    await act(settle);
    const first = screen.getByRole('button', { name: '0' });
    act(() => first.focus());
    scroller().scrollTop = 4000;
    fireEvent.scroll(scroller());
    await act(settle);
    expect(first).toHaveFocus();
    act(() => first.blur());
    scroller().scrollTop = 4200;
    fireEvent.scroll(scroller());
    await act(settle);
    expect(first).not.toBeInTheDocument();
  });

  it('follows stable keys when records reorder and keeps input state with the record', async () => {
    const list = (ids: string[]) => (
      <VirtualList count={ids.length} getKey={index => ids[index]} estimateSize={index => index ? 30 : 45}>
        {index => <input aria-label={ids[index]} />}
      </VirtualList>
    );
    const { rerender } = render(list(['A', 'B', 'C']));
    await act(settle);
    const input = screen.getByLabelText('A');
    fireEvent.change(input, { target: { value: 'draft' } });
    rerender(list(['C', 'A', 'B']));
    await act(settle);
    expect(screen.getByLabelText('A')).toBe(input);
    expect(input).toHaveValue('draft');
    expect(input.closest('[data-index]')).toHaveAttribute('data-index', '1');
    expect(box()).toHaveStyle({ height: '105px' });
  });

  it('shares a viewport, accounts for its header and updates overscan and retained rows', async () => {
    const viewport = document.createElement('div');
    const list = (overscan: number, keep: number[], scrollMargin: number) => (
      <VirtualList count={100} estimateSize={40} viewport={viewport} scrollMargin={scrollMargin}
        overscan={overscan} keep={keep}>
        {index => <div data-testid="row">{index}</div>}
      </VirtualList>
    );
    const { rerender } = render(list(0, [77, -1, 77, 100], 120));
    viewport.scrollTop = 320;
    fireEvent.scroll(viewport);
    await act(settle);
    expect(document.querySelector('[data-slot="scroll-area-viewport"]')).toBeNull();
    expect(rows()).toEqual(['5', '6', '7', '8', '9', '77']);
    rerender(list(1, [], 0));
    await act(settle);
    expect(rows()).toEqual(['7', '8', '9', '10', '11', '12', '13']);
  });
});
