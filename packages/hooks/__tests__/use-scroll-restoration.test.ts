import { describe, it, expect, vi, beforeEach } from 'bun:test';
import { renderHook } from '@testing-library/react';
import { useScrollRestoration } from '../src/use-scroll-restoration';

/** A scroll container that, like a real one, cannot scroll past its content. */
function scrollContainer(maxScroll: number, axis: 'x' | 'y' = 'y') {
  const element = document.createElement('div');
  let position = 0;
  Object.defineProperty(element, axis === 'x' ? 'scrollLeft' : 'scrollTop', {
    get: () => position,
    set: (value: number) => {
      position = Math.max(0, Math.min(value, maxScroll));
    },
  });
  const scrollTo = (value: number) => {
    position = value;
    element.dispatchEvent(new Event('scroll'));
  };
  return { element, scrollTo, position: () => position };
}

function memoryStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: vi.fn((key: string) => values.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => {
      values.set(key, value);
    }),
  };
}

describe('useScrollRestoration', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('restores the saved position, from sessionStorage by default', () => {
    sessionStorage.setItem('rail', '42');
    const { element, position } = scrollContainer(400);

    renderHook(() => useScrollRestoration(element, { storageKey: 'rail' }));

    expect(position()).toBe(42);
  });

  it('does nothing until it has an element', () => {
    const storage = memoryStorage({ rail: '42' });

    renderHook(() => useScrollRestoration(null, { storageKey: 'rail', storage }));

    expect(storage.getItem).not.toHaveBeenCalled();
  });

  it('saves the position after the container scrolls', () => {
    vi.useFakeTimers();
    const storage = memoryStorage();
    const { element, scrollTo } = scrollContainer(400);
    renderHook(() => useScrollRestoration(element, { storageKey: 'rail', storage }));

    scrollTo(100);
    scrollTo(120);
    expect(storage.setItem).not.toHaveBeenCalled();

    vi.advanceTimersByTime(200);
    expect(storage.setItem).toHaveBeenCalledTimes(1);
    expect(storage.setItem).toHaveBeenCalledWith('rail', '120');
    vi.useRealTimers();
  });

  it('saves the last scroll position when unmounted inside the debounce', () => {
    const storage = memoryStorage();
    const { element, scrollTo } = scrollContainer(400);
    const { unmount } = renderHook(() =>
      useScrollRestoration(element, { storageKey: 'rail', storage }),
    );

    scrollTo(120);
    unmount();

    expect(storage.setItem).toHaveBeenCalledWith('rail', '120');
  });

  it('keeps the saved position when the content is not there to restore it yet', () => {
    const storage = memoryStorage({ rail: '500' });
    const { element, position } = scrollContainer(40);
    const { unmount } = renderHook(() =>
      useScrollRestoration(element, { storageKey: 'rail', storage }),
    );
    expect(position()).toBe(40);

    // The browser reports the restore as a scroll.
    element.dispatchEvent(new Event('scroll'));
    unmount();

    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('saves a scroll that follows a restore', () => {
    const storage = memoryStorage({ rail: '100' });
    const { element, scrollTo } = scrollContainer(400);
    const { unmount } = renderHook(() =>
      useScrollRestoration(element, { storageKey: 'rail', storage }),
    );

    element.dispatchEvent(new Event('scroll'));
    scrollTo(250);
    scrollTo(100);
    unmount();

    expect(storage.setItem).toHaveBeenCalledWith('rail', '100');
  });

  it('goes to the start for a key saved at the start', () => {
    const storage = memoryStorage({ a: '120', b: '0' });
    const { element, position } = scrollContainer(400);
    const { rerender } = renderHook(
      ({ storageKey }) => useScrollRestoration(element, { storageKey, storage }),
      { initialProps: { storageKey: 'a' } },
    );
    expect(position()).toBe(120);

    rerender({ storageKey: 'b' });
    expect(position()).toBe(0);
  });

  it('works without storage when the browser blocks sessionStorage itself', () => {
    const original = Object.getOwnPropertyDescriptor(window, 'sessionStorage');
    const blocked = {
      configurable: true,
      get: () => {
        throw new DOMException('Access is denied', 'SecurityError');
      },
    };
    Object.defineProperty(window, 'sessionStorage', blocked);
    Object.defineProperty(globalThis, 'sessionStorage', blocked);
    try {
      const { element } = scrollContainer(400);
      expect(() => renderHook(() => useScrollRestoration(element, { storageKey: 'rail' }))).not.toThrow();
    } finally {
      if (original) {
        Object.defineProperty(window, 'sessionStorage', original);
        Object.defineProperty(globalThis, 'sessionStorage', original);
      }
    }
  });

  it('restores from the inline start in right-to-left layouts', () => {
    const storage = memoryStorage({ strip: '30' });
    const element = document.createElement('div');
    element.style.direction = 'rtl';
    document.body.append(element);
    let scrollLeft = 0;
    Object.defineProperty(element, 'scrollLeft', {
      get: () => scrollLeft,
      set: (value: number) => {
        scrollLeft = value;
      },
    });

    renderHook(() => useScrollRestoration(element, { storageKey: 'strip', axis: 'x', storage }));

    // RTL scrollLeft is 0 at the start and negative towards the end.
    expect(scrollLeft).toBe(-30);
    element.remove();
  });

  it('survives storage that throws', () => {
    const storage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    const { element, scrollTo } = scrollContainer(400);

    const { unmount } = renderHook(() =>
      useScrollRestoration(element, { storageKey: 'rail', storage }),
    );
    scrollTo(50);

    expect(() => unmount()).not.toThrow();
  });
});
