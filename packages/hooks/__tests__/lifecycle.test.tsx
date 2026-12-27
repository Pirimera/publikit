import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { act, renderHook } from '@testing-library/react';
import { StrictMode, useEffect } from 'react';
import {
  useElapsedSeconds,
  useIsMobile,
  useLiveTimestamp,
  useNow,
  usePersistentDraft,
  usePullToRefresh,
  useScrollOverflow,
  useScrollRestoration,
  useVirtualKeyboardOpen,
} from '../src';

/** Listeners added and not removed again, per target. React itself keeps `selectionchange` on the document. */
function countListeners(targets: Record<string, EventTarget>) {
  const open = new Map<string, number>();
  for (const [name, target] of Object.entries(targets)) {
    const add = target.addEventListener.bind(target);
    const remove = target.removeEventListener.bind(target);
    const change = (type: string, by: number) => open.set(`${name} ${type}`, (open.get(`${name} ${type}`) ?? 0) + by);
    vi.spyOn(target, 'addEventListener').mockImplementation((type: string, ...rest: unknown[]) => {
      change(type, 1);
      (add as (...args: unknown[]) => void)(type, ...rest);
    });
    vi.spyOn(target, 'removeEventListener').mockImplementation((type: string, ...rest: unknown[]) => {
      change(type, -1);
      (remove as (...args: unknown[]) => void)(type, ...rest);
    });
  }
  return () => Object.fromEntries([...open].filter(([name, count]) => count !== 0 && name !== 'document selectionchange'));
}

describe('StrictMode, which mounts every effect twice', () => {
  beforeEach(() => vi.useFakeTimers());

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('keeps one listener per event while mounted and leaves nothing behind', () => {
    const element = document.createElement('div');
    const media = Object.assign(new EventTarget(), { matches: false });
    vi.spyOn(window, 'matchMedia').mockReturnValue(media as unknown as MediaQueryList);
    const viewport = Object.assign(new EventTarget(), { height: 800, scale: 1 });
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
    const open = countListeners({ document, element, media, viewport });
    const date = new Date(Date.now() - 5000);

    const { result, unmount } = renderHook(
      () => {
        useNow(1000);
        useElapsedSeconds(date.getTime());
        useLiveTimestamp(date);
        useIsMobile();
        useVirtualKeyboardOpen();
        useScrollOverflow(element);
        useScrollRestoration(element, { storageKey: 'list' });
        const { containerRef } = usePullToRefresh({ onRefresh: () => Promise.resolve() });
        useEffect(() => containerRef(element), [containerRef]);
        return usePersistentDraft('note', { initial: '' });
      },
      { wrapper: StrictMode },
    );
    act(() => result.current.setValue('typed'));

    // Two clocks (1 s and 10 s), the draft and the scroll position watch the document.
    expect(open()).toEqual({
      'document visibilitychange': 4,
      'element scroll': 2,
      'element touchstart': 1,
      'element touchmove': 1,
      'element touchend': 1,
      'element touchcancel': 1,
      'media change': 1,
      'viewport resize': 1,
    });

    unmount();
    expect(open()).toEqual({});
    expect(vi.getTimerCount()).toBe(0);
    localStorage.clear();
  });
});
