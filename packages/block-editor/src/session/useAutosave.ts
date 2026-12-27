/**
 * Debounced autosave + flush. Payload is taken at flush time from a ref, so
 * timer closures never write a stale snapshot.
 */

import { useCallback, useEffect, useMemo, useRef } from 'react';

const DEFAULT_DELAY_MS = 2000;

export interface UseAutosaveOptions<T> {
  delayMs?: number;
  /** Persist recovery / schedule a remote write for the pending payload. */
  onSchedule: (payload: T) => void;
  /** Write the pending payload now. */
  save: (payload: T) => Promise<boolean>;
  /** When false, arming is a no-op (still allows flush of an already-pending write). */
  enabled?: boolean;
}

export interface UseAutosaveResult<T> {
  /** A manual draft only runs on explicit flush, never on a timer or teardown. */
  schedule: (payload: T, manual?: boolean) => void;
  /** Cancel timer and return the pending payload, if any. */
  takePending: () => T | undefined;
  /** Flush pending write now. Resolves true when nothing was pending or write ok. */
  flush: () => Promise<boolean>;
  /** Explicit saves participate in the same close and publish barrier. */
  saveNow: (payload: T) => Promise<boolean>;
  /** Wait for an active remote write without sending a manual draft. */
  waitForSave: () => Promise<boolean> | null;
  /** Forget a failed write after explicitly reloading the server copy. */
  reset: () => void;
  /** Whether a payload is waiting for the timer. */
  hasPending: () => boolean;
}

export function useAutosave<T>({
  delayMs = DEFAULT_DELAY_MS,
  onSchedule,
  save,
  enabled = true,
}: UseAutosaveOptions<T>): UseAutosaveResult<T> {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingRef = useRef<T | undefined>(undefined);
  const saveRef = useRef(save);
  const onScheduleRef = useRef(onSchedule);

  useEffect(() => {
    saveRef.current = save;
  }, [save]);

  useEffect(() => {
    onScheduleRef.current = onSchedule;
  }, [onSchedule]);

  const takePending = useCallback((): T | undefined => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const pending = pendingRef.current;
    pendingRef.current = undefined;
    return pending;
  }, []);

  // The session serializes writes. Waiting for the latest one also waits for
  // its predecessors, even if the debounce timer already fired.
  const latest = useRef<Promise<boolean> | null>(null);
  const waitForSave = useCallback(() => latest.current, []);
  const reset = useCallback(() => {
    takePending();
    latest.current = null;
  }, [takePending]);

  const saveNow = useCallback((payload: T) => {
    takePending();
    try {
      latest.current = saveRef.current(payload).catch(() => false);
    } catch {
      latest.current = Promise.resolve(false);
    }
    return latest.current;
  }, [takePending]);

  const flush = useCallback((): Promise<boolean> => {
    const pending = pendingRef.current;
    const write = pending === undefined ? latest.current : saveNow(pending);
    if (!write) return Promise.resolve(true);
    return write.then((ok) => ok && latest.current === write && pendingRef.current === undefined);
  }, [saveNow]);

  const schedule = useCallback(
    (payload: T, manual = false) => {
      // Always notify (e.g. local recovery); remote arming is gated by `enabled`.
      onScheduleRef.current(payload);
      if (!enabled) return;
      pendingRef.current = payload;
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = manual ? null : setTimeout(() => { void flush(); }, delayMs);
    },
    [delayMs, enabled, flush],
  );

  const hasPending = useCallback(() => pendingRef.current !== undefined, []);

  // Flush when the tab is backgrounded (may never unmount).
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && timerRef.current !== null) {
        void flush();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (timerRef.current !== null) void flush();
    };
  }, [flush]);

  return useMemo(() => ({ schedule, takePending, flush, saveNow, reset, waitForSave, hasPending }),
    [schedule, takePending, flush, saveNow, reset, waitForSave, hasPending]);
}
