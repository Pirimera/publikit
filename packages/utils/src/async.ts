/**
 * Debounced function with cancel and flush helpers.
 */
export interface DebouncedFunction<A extends unknown[]> {
  (...args: A): void;
  cancel(): void;
  flush(): void;
}

/**
 * Debounce a function — only invoke after `ms` milliseconds of inactivity.
 */
export function debounce<A extends unknown[], R>(
  fn: (...args: A) => R,
  ms: number
): DebouncedFunction<A> {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let lastArgs: A | null = null;

  // Cleared before the call, so `fn` can call the debounced function again.
  const invoke = () => {
    const args = lastArgs;
    timeoutId = null;
    lastArgs = null;
    if (args) fn(...args);
  };

  const debounced = (...args: A) => {
    lastArgs = args;
    if (timeoutId) clearTimeout(timeoutId);
    timeoutId = setTimeout(invoke, ms);
  };

  debounced.cancel = () => {
    if (timeoutId) clearTimeout(timeoutId);
    timeoutId = null;
    lastArgs = null;
  };

  debounced.flush = () => {
    if (!timeoutId) return;
    clearTimeout(timeoutId);
    invoke();
  };

  return debounced;
}

/**
 * Run async work over items with a fixed concurrency pool. Results keep the
 * order of `items`; a `concurrency` below 1 (or not a number) runs one at a time.
 *
 * The first rejection rejects the whole run and no further item is started; work
 * already in flight is not aborted. Catch inside `worker` to process every item.
 */
export async function runWithConcurrency<T, R>(
  items: readonly T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  if (items.length === 0) return [];

  const limit = Math.max(1, Math.min(Math.floor(concurrency) || 1, items.length));
  const results = new Array<R>(items.length);
  let nextIndex = 0;
  let failed = false;

  async function runWorker(): Promise<void> {
    while (!failed && nextIndex < items.length) {
      const current = nextIndex;
      nextIndex += 1;
      try {
        results[current] = await worker(items[current], current);
      } catch (error) {
        failed = true;
        throw error;
      }
    }
  }

  await Promise.all(Array.from({ length: limit }, () => runWorker()));
  return results;
}
