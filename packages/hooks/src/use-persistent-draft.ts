import { useCallback, useEffect, useEffectEvent, useMemo, useState, useSyncExternalStore } from 'react';
import { debounce } from '@publikit/utils';

import { flushWhenHidden, getBrowserStorage } from './browser-storage';

const SAVE_DEBOUNCE_MS = 300;

export interface DraftStorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface UsePersistentDraftOptions<T> {
  /** Value when nothing is stored (and after `clear`). */
  initial: T;
  /** Where drafts are kept; pass the same object on every render. Default `localStorage`. */
  storage?: DraftStorageAdapter;
  /** A draft this returns true for is removed instead of stored. Default: never. */
  isEmpty?: (value: T) => boolean;
  /** Checks a stored value (parsed JSON); return `null` to ignore it. Default: taken as is. */
  parse?: (stored: unknown) => T | null;
  /** Quiet time before an edit is written. Default 300 ms. */
  debounceMs?: number;
}

export interface UsePersistentDraftReturn<T> {
  value: T;
  /** Records an edit. Accepts a value or an updater, like `useState`. */
  setValue: (update: T | ((current: T) => T)) => void;
  /** Back to `initial` and removes the stored draft at once (e.g. after sending). */
  clear: () => void;
}

interface DraftState<T> {
  key: string | null;
  value: T;
  /** Changed by the user since it was read, so it needs writing. */
  dirty: boolean;
}

function readDraft<T>(
  storage: DraftStorageAdapter | null,
  key: string | null,
  parse: ((stored: unknown) => T | null) | undefined,
): T | null {
  if (!storage || !key) return null;
  try {
    const raw = storage.getItem(key);
    if (raw === null) return null;
    const stored: unknown = JSON.parse(raw);
    return parse ? parse(stored) : (stored as T);
  } catch {
    // Blocked storage (private mode, sandboxed frame) or a value that is not JSON.
    return null;
  }
}

function writeDraft<T>(storage: DraftStorageAdapter, key: string, value: T, empty: boolean): void {
  try {
    if (empty) storage.removeItem(key);
    else storage.setItem(key, JSON.stringify(value));
  } catch {
    // Blocked or full storage; the draft then lives only in memory.
  }
}

const subscribeToNothing = () => () => undefined;

/** `false` on the server and while its markup hydrates, `true` in every other render. */
function useIsHydrated(): boolean {
  return useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
}

/**
 * A draft that survives unmounts and reloads: kept per `key` in storage, written a moment after
 * the last edit (and at once when the key changes, the component unmounts or the page is hidden).
 * A `null` key keeps the draft in memory only. Storage failures are ignored.
 *
 * Server markup shows `initial`; the stored draft replaces it as soon as the page has hydrated.
 */
export function usePersistentDraft<T>(
  draftKey: string | null,
  options: UsePersistentDraftOptions<T>,
): UsePersistentDraftReturn<T> {
  const { initial, storage, isEmpty, parse, debounceMs = SAVE_DEBOUNCE_MS } = options;
  const key = useIsHydrated() ? draftKey : null;
  const store = useMemo(() => storage ?? getBrowserStorage('localStorage'), [storage]);

  const [state, setState] = useState<DraftState<T>>(() => ({
    key,
    value: readDraft(store, key, parse) ?? initial,
    dirty: false,
  }));
  let current = state;
  if (state.key !== key) {
    current = { key, value: readDraft(store, key, parse) ?? initial, dirty: false };
    setState(current);
  }

  const save = useMemo(
    () =>
      key && store
        ? debounce((value: T, empty: boolean) => writeDraft(store, key, value, empty), debounceMs)
        : null,
    [key, store, debounceMs],
  );

  useEffect(() => {
    if (!save) return;
    const stopWatching = flushWhenHidden(save.flush);
    return () => {
      stopWatching();
      save.flush();
    };
  }, [save]);

  // An event, so that a new `isEmpty` on every render does not write again.
  const isBlank = useEffectEvent((value: T) => isEmpty?.(value) ?? false);

  useEffect(() => {
    if (state.dirty && state.key === key) save?.(state.value, isBlank(state.value));
  }, [state, key, save]);

  const setValue = useCallback((update: T | ((current: T) => T)) => {
    setState((previous) => ({
      key: previous.key,
      value: typeof update === 'function' ? (update as (current: T) => T)(previous.value) : update,
      dirty: true,
    }));
  }, []);

  const clear = useCallback(() => {
    save?.cancel();
    if (store && key) writeDraft(store, key, initial, true);
    setState({ key, value: initial, dirty: false });
  }, [save, store, key, initial]);

  return { value: current.value, setValue, clear };
}
