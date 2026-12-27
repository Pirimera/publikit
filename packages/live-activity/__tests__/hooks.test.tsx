import { describe, expect, it, vi, beforeEach, afterEach } from 'bun:test';
import { act, render, renderHook } from '@testing-library/react';
import { useEffect, type ReactNode } from 'react';
import { Bell, Phone, Upload } from 'lucide-react';
import { LiveActivityProvider } from '../src/context';
import {
  useLiveActivity,
  useLiveActivityPeek,
  useLiveActivityPresenter,
  useLiveCountdown,
} from '../src/hooks';
import { LIVE_ACTIVITY_PEEK_MS } from '../src/store';
import { LIVE_ACTIVITY_PRIORITY, type LiveActivity } from '../src/types';

const showPeekToast = vi.fn();
vi.mock('../src/PeekToast', () => ({
  showPeekToast: (peek: unknown) => showPeekToast(peek),
  createPeekFallback: () => ({ show: showPeekToast, clear: () => undefined }),
}));

const wrapper = ({ children }: { children: ReactNode }) => <LiveActivityProvider>{children}</LiveActivityProvider>;
const message = { id: 'm1', tone: 'primary' as const, icon: Bell, title: 'Ada' };

describe('useLiveActivityPeek', () => {
  beforeEach(() => {
    showPeekToast.mockClear();
  });

  it('falls back to a toast when no presenter is mounted', () => {
    const { result } = renderHook(() => useLiveActivityPeek(), { wrapper });
    act(() => result.current(message));
    expect(showPeekToast).toHaveBeenCalledWith(message);
  });

  it('falls back to a toast without a provider', () => {
    const { result } = renderHook(() => useLiveActivityPeek());
    act(() => result.current(message));
    expect(showPeekToast).toHaveBeenCalledWith(message);
  });

  it('routes to the presenter when one is mounted', () => {
    const { result } = renderHook(
      () => ({ peek: useLiveActivityPeek(), presenter: useLiveActivityPresenter() }),
      { wrapper },
    );
    act(() => result.current.peek(message));
    expect(showPeekToast).not.toHaveBeenCalled();
    expect(result.current.presenter.peek?.id).toBe('m1');

    act(() => result.current.presenter.dismissPeek('m1'));
    expect(result.current.presenter.peek).toBeNull();
  });

  it('flushes to toast only when a live scope loses its presenter', async () => {
    function Presenter() {
      useLiveActivityPresenter();
      return null;
    }
    let send!: ReturnType<typeof useLiveActivityPeek>;
    function Publisher() {
      const publish = useLiveActivityPeek();
      useEffect(() => { send = publish; }, [publish]);
      return null;
    }
    const { rerender } = render(<LiveActivityProvider><Publisher /><Presenter /></LiveActivityProvider>);
    act(() => {
      send(message);
      send({ ...message, id: 'm2', title: 'Bob' });
    });
    rerender(<LiveActivityProvider><Publisher /></LiveActivityProvider>);
    await Promise.resolve();
    expect(showPeekToast).toHaveBeenCalledTimes(2);
    expect(showPeekToast).toHaveBeenCalledWith(message);
    expect(showPeekToast).toHaveBeenCalledWith(expect.objectContaining({ id: 'm2' }));
  });

  it('drops pending peeks and rejects late callbacks on provider teardown', async () => {
    const { result, unmount } = renderHook(
      () => ({ send: useLiveActivityPeek(), presenter: useLiveActivityPresenter() }), { wrapper },
    );
    const { send } = result.current;
    act(() => send(message));
    unmount();
    send(message);
    await Promise.resolve();
    expect(showPeekToast).not.toHaveBeenCalled();
  });
});

describe('useLiveActivity', () => {
  for (const removeFirst of [true, false]) {
    it(`retains the other activity and countdown when removing the ${removeFirst ? 'older' : 'newer'} owner`, () => {
      const startsAt = Date.now() + 60_000;
      const one = { ...message, title: 'First', priority: 1, startsAt };
      const two = { ...message, title: 'Second', priority: 1, startsAt };
      const { result, rerender } = renderHook(({ first, second }) => {
        useLiveActivity(first ? one : null);
        useLiveCountdown(first ? one : null);
        useLiveActivity(second ? two : null);
        useLiveCountdown(second ? two : null);
        return useLiveActivityPresenter();
      }, { wrapper, initialProps: { first: true, second: true } });
      expect(result.current.activities[0].title).toBe('Second');
      rerender({ first: !removeFirst, second: removeFirst });
      const title = removeFirst ? 'Second' : 'First';
      expect(result.current.activities[0]?.title).toBe(title);
      expect(result.current.countdown?.title).toBe(title);
    });
  }

  it('keeps publish order when the same activity is updated', () => {
    const a: LiveActivity = {
      id: 'a',
      priority: LIVE_ACTIVITY_PRIORITY.normal,
      tone: 'primary',
      icon: Upload,
      title: 'A',
      progress: 10,
    };
    const b: LiveActivity = {
      id: 'b',
      priority: LIVE_ACTIVITY_PRIORITY.normal,
      tone: 'primary',
      icon: Phone,
      title: 'B',
    };
    const { result, rerender } = renderHook(
      ({ first }: { first: LiveActivity }) => {
        useLiveActivity(first);
        useLiveActivity(b);
        return useLiveActivityPresenter();
      },
      { wrapper, initialProps: { first: a } },
    );
    expect(result.current.activities.map((x) => x.id)).toEqual(['a', 'b']);
    act(() => rerender({ first: { ...a, progress: 20 } }));
    expect(result.current.activities.map((x) => x.id)).toEqual(['a', 'b']);
    expect(result.current.activities[0]?.progress).toBe(20);
  });

  it('removes the activity on unmount and when the id changes', () => {
    const first: LiveActivity = {
      id: 'upload-1',
      priority: LIVE_ACTIVITY_PRIORITY.normal,
      tone: 'primary',
      icon: Upload,
      title: 'One',
    };
    const second: LiveActivity = { ...first, id: 'upload-2', title: 'Two' };
    const { result, rerender } = renderHook(
      ({ activity }: { activity: LiveActivity | null }) => {
        useLiveActivity(activity);
        return useLiveActivityPresenter();
      },
      { wrapper, initialProps: { activity: first as LiveActivity | null } },
    );
    expect(result.current.activities.map((x) => x.id)).toEqual(['upload-1']);
    act(() => rerender({ activity: second }));
    expect(result.current.activities.map((x) => x.id)).toEqual(['upload-2']);
    act(() => rerender({ activity: null }));
    expect(result.current.activities).toEqual([]);
  });
});

describe('useLiveCountdown', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-06T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('publishes and clears the soonest future countdown', () => {
    const countdown = {
      id: 'review',
      title: 'Design review',
      startsAt: '2026-12-06T13:00:00Z',
    };
    const { result, rerender } = renderHook(
      ({ value }: { value: typeof countdown | null }) => {
        useLiveCountdown(value);
        return useLiveActivityPresenter();
      },
      { wrapper, initialProps: { value: countdown as typeof countdown | null } },
    );
    expect(result.current.countdown?.id).toBe('review');
    act(() => rerender({ value: null }));
    expect(result.current.countdown).toBeNull();
  });
});

describe('useLiveActivityPresenter pause/resume', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('exposes pausePeek and resumePeek for the active peek', () => {
    const { result } = renderHook(
      () => ({ peek: useLiveActivityPeek(), presenter: useLiveActivityPresenter() }),
      { wrapper },
    );
    act(() => result.current.peek(message));
    act(() => {
      result.current.presenter.pausePeek();
      vi.advanceTimersByTime(LIVE_ACTIVITY_PEEK_MS);
    });
    expect(result.current.presenter.peek?.id).toBe('m1');
    act(() => {
      result.current.presenter.resumePeek();
      vi.advanceTimersByTime(LIVE_ACTIVITY_PEEK_MS);
    });
    expect(result.current.presenter.peek).toBeNull();
  });
});
