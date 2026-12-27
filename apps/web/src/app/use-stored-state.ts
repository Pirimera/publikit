import { useEffect, useRef, useState } from 'react';

/** `localStorage` throws when storage is blocked (private modes, sandboxed frames): the website then keeps preferences in memory. */
export function readStored(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStored(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Blocked or full: the choice lasts for this visit only.
  }
}

/**
 * State kept in `localStorage`, so the toolbar and sidebar choices survive a
 * reload. A first visit stores nothing.
 */
export function useStoredState<T>(key: string, parse: (stored: string | null) => T, serialize: (value: T) => string) {
  const [initial] = useState(() => readStored(key));
  const [value, setValue] = useState<T>(() => parse(initial));
  const stored = useRef(initial ?? serialize(value));

  useEffect(() => {
    const current = serialize(value);
    if (stored.current !== current) {
      stored.current = current;
      writeStored(key, current);
    }
  }, [key, serialize, value]);

  return [value, setValue] as const;
}
