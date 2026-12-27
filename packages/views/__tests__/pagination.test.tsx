import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { settle } from '@ui-sdk/core/testing';
import { ActivityView, CalendarView, CardView, InboxView, ListView, TableView, type InfiniteScrollConfig } from '../src';

describe('loading another page', () => {
  const original = globalThis.IntersectionObserver;
  const observers = new Map<Element, () => void>();

  beforeEach(() => {
    globalThis.IntersectionObserver = class {
      constructor(private callback: IntersectionObserverCallback) {}
      private target?: Element;
      observe(target: Element) {
        this.target = target;
        observers.set(target, () => this.callback(
          [{ isIntersecting: true } as IntersectionObserverEntry],
          this as unknown as IntersectionObserver,
        ));
      }
      disconnect() {
        if (this.target) observers.delete(this.target);
      }
    } as unknown as typeof IntersectionObserver;
  });
  afterEach(() => {
    cleanup();
    observers.clear();
    globalThis.IntersectionObserver = original;
  });

  function intersect() {
    const entries = [...observers].filter(([target]) => target.classList.contains('h-px'));
    expect(entries).toHaveLength(1);
    entries[0][1]();
  }

  const layouts = {
    list: () => <ListView {...records} />,
    card: () => <CardView {...records} />,
    agenda: () => <CalendarView items={records.items} renderItem={records.renderItem}
      agendaPagination={records.infiniteScroll} getDate={() => null} />,
    table: () => <TableView {...records} columns={[{ key: 'id', label: 'ID' }]} />,
    activity: () => <ActivityView {...records} getDate={() => null} />,
    inbox: () => <InboxView {...records} getItemLabel={item => item.id} renderPreview={item => item.id} />,
  };
  const loadMore = vi.fn();
  const records = {
    items: [] as { id: string }[],
    renderItem: (item: { id: string }) => item.id,
    infiniteScroll: { hasNextPage: true, onLoadMore: loadMore },
  };
  for (const [viewType, layout] of Object.entries(layouts)) {
    it(`keeps pagination active for an empty filtered page in ${viewType}`, async () => {
      const load = loadMore.mockClear();
      render(layout());
      await act(settle);
      act(intersect);
      expect(load).toHaveBeenCalledTimes(1);
    });
  }

  it('preserves previous rows and retries a controlled failure only on request', async () => {
    const load = vi.fn();
    const list = (config: InfiniteScrollConfig) => (
      <ListView items={[{ id: 'first' }]} renderItem={(item) => item.id}
        infiniteScroll={{ hasNextPage: true, onLoadMore: load, ...config }} />
    );
    const { rerender } = render(list({}));
    await act(settle);
    act(intersect);
    rerender(list({ isFetchingNextPage: true }));
    expect(screen.getByRole('status')).toBeInTheDocument();
    rerender(list({ isFetchNextPageError: true, errorLabel: 'Failed', retryLabel: 'Again' }));
    expect(screen.getByText('first')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Failed');
    expect([...observers.keys()].some((node) => node.classList.contains('h-px'))).toBe(false);
    expect(load).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Again' }));
    expect(load).toHaveBeenCalledTimes(2);
    rerender(list({ hasNextPage: false }));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('deduplicates in-flight requests and catches a rejected fetch', async () => {
    let reject!: (reason: Error) => void;
    const load = vi.fn(() => new Promise<void>((_, fail) => { reject = fail; }));
    render(<ListView items={[]} renderItem={() => null} infiniteScroll={{ hasNextPage: true, onLoadMore: load }} />);
    await act(settle);
    act(() => { intersect(); intersect(); });
    expect(load).toHaveBeenCalledTimes(1);
    await act(async () => {
      reject(new Error('offline'));
      await settle();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(load).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('shows the empty state when loading is disabled', () => {
    render(<ListView items={[]} renderItem={() => null} emptyMessage="None"
      infiniteScroll={{ enabled: false, hasNextPage: true, onLoadMore: vi.fn() }} />);
    expect(screen.getByText('None')).toBeInTheDocument();
  });
});
