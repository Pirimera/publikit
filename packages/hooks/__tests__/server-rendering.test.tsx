import { afterEach, describe, expect, it, vi } from 'bun:test';
import { act } from '@testing-library/react';
import { StrictMode, useState, type ReactNode } from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import {
  useDraftState,
  useIntersectionLoadMore,
  useIsMobile,
  useLatestRef,
  useMediaQuery,
  usePersistentDraft,
  usePullToRefresh,
  useResetOnChange,
  useScrollOverflow,
  useScrollRestoration,
  useVirtualKeyboardOpen,
} from '../src';

let root: Root | null = null;

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  document.body.replaceChildren();
  localStorage.clear();
  sessionStorage.clear();
});

/** Hydrates server markup and returns the element and what React had to recover from. */
function hydrate(node: ReactNode) {
  const container = document.createElement('div');
  container.innerHTML = renderToString(node);
  const served = container.textContent;
  document.body.append(container);
  const errors: unknown[] = [];
  act(() => {
    root = hydrateRoot(container, node, { onRecoverableError: (error) => errors.push(error) });
  });
  return { container, served, errors };
}

function Draft() {
  const { value } = usePersistentDraft('note', { initial: 'empty' });
  return <p>{value}</p>;
}

function Everything() {
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [seed, setSeed] = useState('');
  useResetOnChange(['a'], () => setSeed('seeded'));
  const draft = useDraftState('saved', 'a');
  const latest = useLatestRef(seed);
  const mobile = useIsMobile({ defaultValue: true });
  const dark = useMediaQuery('(prefers-color-scheme: dark)');
  const keyboard = useVirtualKeyboardOpen();
  const { sentinelRef } = useIntersectionLoadMore({ onLoadMore: vi.fn(), hasNextPage: false, isFetchingNextPage: false });
  const { containerRef, isPulling } = usePullToRefresh({ onRefresh: () => Promise.resolve() });
  const { canScrollForward } = useScrollOverflow(element);
  useScrollRestoration(element, { storageKey: 'list' });
  return (
    <div ref={setElement}>
      <div ref={containerRef} />
      <div ref={sentinelRef} />
      {[seed, draft.value, typeof latest, mobile, dark, keyboard, isPulling, canScrollForward].join(' ')}
    </div>
  );
}

describe('server rendering', () => {
  it('hydrates a stored draft without a mismatch, then shows it', () => {
    localStorage.setItem('note', JSON.stringify('stored'));
    const { container, served, errors } = hydrate(<Draft />);

    expect(served).toBe('empty');
    expect(errors).toEqual([]);
    expect(container.textContent).toBe('stored');
  });

  it('hydrates the other hooks without a mismatch', () => {
    window.matchMedia = vi.fn().mockReturnValue({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    const { served, errors } = hydrate(
      <StrictMode>
        <Everything />
      </StrictMode>,
    );

    expect(served).toBe('seeded saved object true false false false false');
    expect(errors).toEqual([]);
  });
});
