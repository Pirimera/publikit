import { useCallback, useContext, useEffect, useLayoutEffect, useState, useSyncExternalStore } from 'react';
import { LiveActivityContext } from './liveActivityContext';
import { showPeekToast } from './PeekToast';
import type { LiveActivity, LiveActivityPeek, LiveActivitySnapshot, LiveCountdown } from './types';

const EMPTY_SNAPSHOT: LiveActivitySnapshot = { activities: [], peek: null, countdown: null };
const noopUnsubscribe = () => undefined;
const subscribeNone = () => noopUnsubscribe;
const getEmptySnapshot = () => EMPTY_SNAPSHOT;
const getFalse = () => false;

function useLiveActivityStore() {
  return useContext(LiveActivityContext);
}

/**
 * Publishes `activity` while the caller is mounted and the value is non-null.
 * Memoize the object (and its action callbacks). Content updates upsert in place
 * and keep publish order; the activity is removed only on unmount or when `id` changes.
 */
export function useLiveActivity(activity: LiveActivity | null): void {
  const store = useLiveActivityStore();
  const [owner] = useState(() => Symbol());
  const id = activity?.id;
  useEffect(() => {
    if (!store || !activity) return;
    store.setActivity(activity, owner);
  }, [activity, owner, store]);
  useEffect(() => {
    if (!store || id === undefined) return;
    return () => store.removeActivity(id, owner);
  }, [id, owner, store]);
}

/**
 * Publishes the caller's next scheduled event. Memoize the object.
 * Content updates upsert; removal happens on unmount or when `id` changes.
 */
export function useLiveCountdown(countdown: LiveCountdown | null): void {
  const store = useLiveActivityStore();
  const [owner] = useState(() => Symbol());
  const id = countdown?.id;
  useEffect(() => {
    if (!store || !countdown) return;
    store.setCountdown(countdown, owner);
  }, [countdown, owner, store]);
  useEffect(() => {
    if (!store || id === undefined) return;
    return () => store.removeCountdown(id, owner);
  }, [id, owner, store]);
}

/**
 * Returns `peek(...)`: the island shows it when mounted, otherwise a toast.
 * Callers never choose the presenter.
 */
export function useLiveActivityPeek(): (peek: LiveActivityPeek) => void {
  const store = useLiveActivityStore();
  return store?.publishPeek ?? showPeekToast;
}

/** True while a presenter (the desktop title bar) is mounted. */
export function useHasLiveActivityPresenter(): boolean {
  const store = useLiveActivityStore();
  return useSyncExternalStore(
    store?.subscribe ?? subscribeNone,
    store?.hasPresenter ?? getFalse,
    getFalse,
  );
}

export interface LiveActivityPresenterApi extends LiveActivitySnapshot {
  dismissPeek: (id: string) => void;
  pausePeek: () => void;
  resumePeek: () => void;
}

/** Registers the caller as the presenter; returns what to render and how to dismiss a peek. */
export function useLiveActivityPresenter(): LiveActivityPresenterApi {
  const store = useLiveActivityStore();
  // Register before any publisher sends from its mount effect.
  useLayoutEffect(() => {
    if (!store) return;
    const unregister = store.registerPresenter();
    return () => {
      const pending = unregister();
      // A replacement presenter or a closing scope takes effect in this commit.
      if (pending.length) queueMicrotask(() => pending.forEach(store.publishPeek));
    };
  }, [store]);
  const snapshot = useSyncExternalStore(
    store?.subscribe ?? subscribeNone,
    store?.getSnapshot ?? getEmptySnapshot,
    store?.getSnapshot ?? getEmptySnapshot,
  );
  const dismissPeek = useCallback((id: string) => store?.dismissPeek(id), [store]);
  const pausePeek = useCallback(() => store?.pausePeek(), [store]);
  const resumePeek = useCallback(() => store?.resumePeek(), [store]);
  return { ...snapshot, dismissPeek, pausePeek, resumePeek };
}
