import { publications } from './publications';
import type {
  LiveActivity,
  LiveActivityPeek,
  LiveActivitySnapshot,
  LiveCountdown,
} from './types';
import { LIVE_COUNTDOWN_GRACE_MS, parseLiveInstant } from './types';

export const LIVE_ACTIVITY_PEEK_MS = 5_000;
const MAX_QUEUED_PEEKS = 5;

export interface LiveActivityStore {
  reset: () => void;
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => LiveActivitySnapshot;
  hasPresenter: () => boolean;
  setActivity: (activity: LiveActivity, owner?: symbol) => void;
  removeActivity: (id: string, owner?: symbol) => void;
  setCountdown: (countdown: LiveCountdown, owner?: symbol) => void;
  removeCountdown: (id: string, owner?: symbol) => void;
  /** Queues a peek for the presenter; false when none is mounted. */
  showPeek: (peek: LiveActivityPeek) => boolean;
  dismissPeek: (id: string) => void;
  /** Pause the active peek timer (hover / focus). Nested calls are counted. */
  pausePeek: () => void;
  /** Resume after `pausePeek`; starts the remaining duration when the depth hits 0. */
  resumePeek: () => void;
  /**
   * Registers a presenter. Cleanup returns any peeks still queued so the caller
   * can fall them back to toast when the last presenter unmounts.
   */
  registerPresenter: () => () => LiveActivityPeek[];
}

/** One store per `LiveActivityProvider` (app root); tests create their own. */
export function createLiveActivityStore(): LiveActivityStore {
  const listeners = new Set<() => void>();
  const activities = publications<LiveActivity>();
  const countdowns = publications<LiveCountdown>();
  const presenters = new Set<symbol>();
  const peekQueue: LiveActivityPeek[] = [];
  let peekTimer: ReturnType<typeof setTimeout> | null = null;
  let countdownTimer: ReturnType<typeof setTimeout> | null = null;
  let remaining = LIVE_ACTIVITY_PEEK_MS;
  let deadline = 0;
  let pauseDepth = 0;
  let expanded = false;
  let snapshot: LiveActivitySnapshot = { activities: [], peek: null, countdown: null };

  function notify() {
    listeners.forEach((listener) => listener());
  }

  function refreshCountdown() {
    if (countdownTimer !== null) clearTimeout(countdownTimer);
    countdownTimer = null;
    const now = Date.now();
    let countdown: LiveCountdown | null = null;
    let earliest = Infinity;
    for (const candidate of countdowns.current()) {
      const at = parseLiveInstant(candidate.startsAt);
      if (at < earliest && at + LIVE_COUNTDOWN_GRACE_MS > now) {
        earliest = at;
        countdown = candidate;
      }
    }
    if (countdown) {
      // Browsers and Node overflow delays above a signed 32-bit integer.
      const delay = Math.min(earliest + LIVE_COUNTDOWN_GRACE_MS - now, 2_147_483_647);
      countdownTimer = setTimeout(refreshCountdown, delay);
    }
    if (snapshot.countdown === countdown) return;
    snapshot = { ...snapshot, countdown };
    notify();
  }

  function stopPeek() {
    if (peekTimer === null) return;
    clearTimeout(peekTimer);
    peekTimer = null;
    remaining = Math.max(0, deadline - Date.now());
  }

  function runPeek() {
    if (peekTimer !== null || !peekQueue.length || pauseDepth || expanded) return;
    deadline = Date.now() + remaining;
    peekTimer = setTimeout(advancePeek, remaining);
  }

  function updateFront() {
    stopPeek();
    remaining = LIVE_ACTIVITY_PEEK_MS;
    snapshot = { ...snapshot, peek: peekQueue[0] ?? null };
    runPeek();
    notify();
  }

  function advancePeek() {
    peekQueue.shift();
    // The old trigger can unmount without dispatching blur or mouseleave.
    pauseDepth = 0;
    updateFront();
  }

  function refreshActivities() {
    const sorted = activities.current().sort((a, b) => b.priority - a.priority);
    if (sorted.length === snapshot.activities.length
      && sorted.every((entry, index) => entry === snapshot.activities[index])) return;
    expanded = sorted.some((entry) => entry.expandPanel);
    if (expanded) {
      stopPeek();
      pauseDepth = 0;
    } else {
      runPeek();
    }
    snapshot = { ...snapshot, activities: sorted };
    notify();
  }

  return {
    reset() {
      stopPeek();
      if (countdownTimer !== null) clearTimeout(countdownTimer);
      countdownTimer = null;
      activities.clear();
      countdowns.clear();
      peekQueue.length = 0;
      presenters.clear();
      listeners.clear();
      pauseDepth = 0;
      expanded = false;
      remaining = LIVE_ACTIVITY_PEEK_MS;
      snapshot = { activities: [], peek: null, countdown: null };
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => snapshot,
    hasPresenter: () => presenters.size > 0,
    setActivity(activity, owner) {
      if (activities.set(activity, owner)) refreshActivities();
    },
    removeActivity(id, owner) {
      if (activities.remove(id, owner)) refreshActivities();
    },
    setCountdown(countdown, owner) {
      if (countdowns.set(countdown, owner)) refreshCountdown();
    },
    removeCountdown(id, owner) {
      if (countdowns.remove(id, owner)) refreshCountdown();
    },
    showPeek(peek) {
      if (!presenters.size) return false;
      const index = peekQueue.findIndex((entry) => entry.id === peek.id);
      if (index >= 0) {
        peekQueue[index] = peek;
        if (index === 0) updateFront();
        return true;
      }
      // Preserve the visible item and its deadline. Drop the oldest waiting item.
      if (peekQueue.length === MAX_QUEUED_PEEKS) peekQueue.splice(1, 1);
      peekQueue.push(peek);
      if (peekQueue.length === 1) updateFront();
      return true;
    },
    dismissPeek(id) {
      if (peekQueue[0]?.id === id) advancePeek();
    },
    pausePeek() {
      if (!peekQueue.length || expanded) return;
      pauseDepth += 1;
      stopPeek();
    },
    resumePeek() {
      if (!pauseDepth) return;
      pauseDepth -= 1;
      runPeek();
    },
    registerPresenter() {
      const token = Symbol();
      presenters.add(token);
      if (presenters.size > 1) {
        console.warn(
          '@publikit/live-activity: more than one presenter is registered. Mount a single useLiveActivityPresenter.',
        );
      } else {
        notify();
      }
      return () => {
        if (!presenters.delete(token) || presenters.size) return [];
        const remainingPeeks = peekQueue.splice(0);
        pauseDepth = 0;
        if (remainingPeeks.length) updateFront();
        else notify();
        return remainingPeeks;
      };
    },
  };
}
