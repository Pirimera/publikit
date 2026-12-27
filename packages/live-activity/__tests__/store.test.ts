import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { Bell, Phone, Upload } from 'lucide-react';
import { LIVE_ACTIVITY_PEEK_MS, createLiveActivityStore, type LiveActivityStore } from '../src/store';
import { parseLiveInstant, LIVE_ACTIVITY_PRIORITY, LIVE_COUNTDOWN_GRACE_MS, type LiveActivity } from '../src/types';

const upload: LiveActivity = {
  id: 'upload',
  priority: LIVE_ACTIVITY_PRIORITY.normal,
  tone: 'primary',
  icon: Upload,
  title: 'Uploading',
};

const call: LiveActivity = {
  id: 'call',
  priority: LIVE_ACTIVITY_PRIORITY.critical,
  tone: 'success',
  icon: Phone,
  title: 'Call',
};

const peek = (id: string, title = id) => ({ id, tone: 'primary' as const, icon: Bell, title });

describe('createLiveActivityStore', () => {
  let store: LiveActivityStore;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-06T12:00:00Z'));
    store = createLiveActivityStore();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('orders activities by priority, then publish order, and updates in place', () => {
    store.setActivity(upload);
    store.setActivity(call);
    expect(store.getSnapshot().activities.map((a) => a.id)).toEqual(['call', 'upload']);

    store.setActivity({ ...upload, title: 'Uploading 2' });
    expect(store.getSnapshot().activities.map((a) => a.id)).toEqual(['call', 'upload']);
    expect(store.getSnapshot().activities[1]?.title).toBe('Uploading 2');

    store.removeActivity('call');
    expect(store.getSnapshot().activities.map((a) => a.id)).toEqual(['upload']);
  });

  it('preserves tie-break order when an equal-priority activity is upserted', () => {
    const a: LiveActivity = { ...upload, id: 'a', title: 'A' };
    const b: LiveActivity = { ...upload, id: 'b', title: 'B', icon: Phone };
    store.setActivity(a);
    store.setActivity(b);
    expect(store.getSnapshot().activities.map((x) => x.id)).toEqual(['a', 'b']);
    store.setActivity({ ...a, progress: 40 });
    expect(store.getSnapshot().activities.map((x) => x.id)).toEqual(['a', 'b']);
  });

  it('notifies subscribers and keeps snapshot identity between changes', () => {
    const listener = vi.fn();
    store.subscribe(listener);
    const before = store.getSnapshot();
    expect(store.getSnapshot()).toBe(before);
    store.setActivity(upload);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(store.getSnapshot()).not.toBe(before);
  });

  it('skips unchanged values and countdowns outside the snapshot', () => {
    store.setActivity(upload);
    store.setCountdown({ id: 'one', title: 'First', startsAt: Date.now() });
    const before = store.getSnapshot();
    const listener = vi.fn();
    store.subscribe(listener);
    store.setActivity({ ...upload });
    store.setCountdown({ id: 'two', title: 'Second', startsAt: Date.now() + 1000 });
    expect(store.getSnapshot()).toBe(before);
    expect(listener).not.toHaveBeenCalled();
  });

  it('keeps the current deadline on overflow and replaces queued duplicates in place', () => {
    store.registerPresenter();
    store.showPeek(peek('a'));
    vi.advanceTimersByTime(4000);
    for (const id of ['b', 'c', 'd', 'e', 'f']) store.showPeek(peek(id));
    store.showPeek(peek('c', 'Updated'));
    expect(store.getSnapshot().peek?.id).toBe('a');
    vi.advanceTimersByTime(1000);
    expect(store.getSnapshot().peek?.title).toBe('Updated');
    store.dismissPeek('c');
    expect(store.getSnapshot().peek?.id).toBe('d');
  });

  it('releases hover and focus when dismissal removes the trigger', () => {
    store.registerPresenter();
    store.showPeek(peek('a'));
    store.showPeek(peek('b'));
    store.pausePeek();
    store.pausePeek();
    store.resumePeek();
    vi.advanceTimersByTime(LIVE_ACTIVITY_PEEK_MS);
    expect(store.getSnapshot().peek?.id).toBe('a');
    store.dismissPeek('a');
    vi.advanceTimersByTime(LIVE_ACTIVITY_PEEK_MS);
    expect(store.getSnapshot().peek).toBeNull();
  });

  it('releases a removed trigger when the expanded panel closes', () => {
    store.registerPresenter();
    store.showPeek(peek('a'));
    vi.advanceTimersByTime(3000);
    store.pausePeek();
    store.setActivity({ ...call, expandPanel: true });
    vi.advanceTimersByTime(6000);
    store.removeActivity(call.id);
    vi.advanceTimersByTime(1999);
    expect(store.getSnapshot().peek?.id).toBe('a');
    vi.advanceTimersByTime(1);
    expect(store.getSnapshot().peek).toBeNull();
  });

  it('bounds long delays and rejects out-of-range dates', () => {
    const timer = vi.spyOn(globalThis, 'setTimeout');
    try {
      store.setCountdown({ id: 'long', title: 'Later', startsAt: Date.now() + 3_000_000_000 });
      expect(timer.mock.calls[0]?.[1]).toBe(2_147_483_647);
      expect(parseLiveInstant(Infinity)).toBeNaN();
      expect(parseLiveInstant(9e15)).toBeNaN();
    } finally {
      timer.mockRestore();
    }
  });

  it('does not let stale cleanup remove a replacement presenter', () => {
    const release = store.registerPresenter();
    release();
    store.registerPresenter();
    store.showPeek(peek('new'));
    expect(release()).toEqual([]);
    expect(store.hasPresenter()).toBe(true);
  });

  it('refuses peeks without a presenter', () => {
    expect(store.showPeek(peek('p'))).toBe(false);
    expect(store.getSnapshot().peek).toBeNull();
  });

  it('shows queued peeks one at a time and advances on timeout or dismiss', () => {
    store.registerPresenter();
    store.showPeek(peek('one'));
    store.showPeek(peek('two'));
    store.showPeek(peek('three'));
    expect(store.getSnapshot().peek?.id).toBe('one');

    vi.advanceTimersByTime(LIVE_ACTIVITY_PEEK_MS);
    expect(store.getSnapshot().peek?.id).toBe('two');

    store.dismissPeek('two');
    expect(store.getSnapshot().peek?.id).toBe('three');

    vi.advanceTimersByTime(LIVE_ACTIVITY_PEEK_MS);
    expect(store.getSnapshot().peek).toBeNull();
  });

  it('resets the timer when the current peek is re-shown with the same id', () => {
    store.registerPresenter();
    store.showPeek(peek('one', 'v1'));
    vi.advanceTimersByTime(LIVE_ACTIVITY_PEEK_MS - 1_000);
    store.showPeek(peek('one', 'v2'));
    expect(store.getSnapshot().peek?.title).toBe('v2');
    vi.advanceTimersByTime(LIVE_ACTIVITY_PEEK_MS - 1_000);
    expect(store.getSnapshot().peek?.id).toBe('one');
    vi.advanceTimersByTime(1_000);
    expect(store.getSnapshot().peek).toBeNull();
  });

  it('pauses and resumes the peek timer with remaining time', () => {
    store.registerPresenter();
    store.showPeek(peek('one'));
    vi.advanceTimersByTime(2_000);
    store.pausePeek();
    vi.advanceTimersByTime(LIVE_ACTIVITY_PEEK_MS);
    expect(store.getSnapshot().peek?.id).toBe('one');
    store.resumePeek();
    vi.advanceTimersByTime(2_999);
    expect(store.getSnapshot().peek?.id).toBe('one');
    vi.advanceTimersByTime(1);
    expect(store.getSnapshot().peek).toBeNull();
  });

  it('holds the peek timer while an expandPanel activity is present', () => {
    store.registerPresenter();
    store.showPeek(peek('one'));
    store.setActivity({ ...call, expandPanel: true });
    vi.advanceTimersByTime(LIVE_ACTIVITY_PEEK_MS);
    expect(store.getSnapshot().peek?.id).toBe('one');
    store.removeActivity('call');
    vi.advanceTimersByTime(LIVE_ACTIVITY_PEEK_MS);
    expect(store.getSnapshot().peek).toBeNull();
  });

  it('returns remaining peeks when the last presenter unmounts', () => {
    const unregister = store.registerPresenter();
    store.showPeek(peek('one'));
    store.showPeek(peek('two'));
    const remaining = unregister();
    expect(store.hasPresenter()).toBe(false);
    expect(store.getSnapshot().peek).toBeNull();
    expect(remaining.map((p) => p.id)).toEqual(['one', 'two']);
  });

  it('exposes the soonest future countdown and skips past ones', () => {
    store.setCountdown({ id: 'past', title: 'Past', startsAt: '2026-10-15T10:00:00Z' });
    store.setCountdown({ id: 'later', title: 'Later', startsAt: '2026-12-06T14:00:00Z' });
    store.setCountdown({ id: 'sooner', title: 'Sooner', startsAt: '2026-12-06T13:00:00Z' });
    expect(store.getSnapshot().countdown?.id).toBe('sooner');
  });

  it('keeps a countdown through the grace window then drops it', () => {
    store.setCountdown({ id: 'now', title: 'Starting', startsAt: '2026-12-06T12:00:00Z' });
    expect(store.getSnapshot().countdown?.id).toBe('now');
    vi.advanceTimersByTime(LIVE_COUNTDOWN_GRACE_MS);
    expect(store.getSnapshot().countdown).toBeNull();
  });

  it('accepts epoch ms for countdown startsAt', () => {
    const soon = Date.now() + 60_000;
    store.setCountdown({ id: 'ms', title: 'Soon', startsAt: soon });
    expect(store.getSnapshot().countdown?.id).toBe('ms');
  });

  it('warns in development when a second presenter registers', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    store.registerPresenter();
    store.registerPresenter();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
