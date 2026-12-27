import { describe, it, expect, vi, beforeEach, afterEach } from 'bun:test';
import { debounce, runWithConcurrency } from '../src/async';

describe('debounce', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('invokes the function after the delay', () => {
    const fn = vi.fn();
    const debounced = debounce(fn, 100);

    debounced('a');
    expect(fn).not.toHaveBeenCalled();

    vi.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledWith('a');
  });

  it('uses the latest arguments after rapid calls', () => {
    const fn = vi.fn();
    const debounced = debounce(fn, 100);

    debounced('a');
    vi.advanceTimersByTime(50);
    debounced('b');
    vi.advanceTimersByTime(99);
    expect(fn).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(fn).toHaveBeenCalledOnce();
    expect(fn).toHaveBeenCalledWith('b');
  });

  it('cancels pending invocation', () => {
    const fn = vi.fn();
    const debounced = debounce(fn, 100);

    debounced('a');
    debounced.cancel();

    vi.advanceTimersByTime(100);
    expect(fn).not.toHaveBeenCalled();
  });

  it('flushes pending invocation immediately', () => {
    const fn = vi.fn();
    const debounced = debounce(fn, 100);

    debounced('a');
    debounced.flush();

    expect(fn).toHaveBeenCalledWith('a');
    vi.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('does nothing when flushing without a pending invocation', () => {
    const fn = vi.fn();
    const debounced = debounce(fn, 100);

    debounced.flush();
    expect(fn).not.toHaveBeenCalled();
  });

  it('keeps a call made while the function runs', () => {
    const seen: string[] = [];
    const debounced = debounce((value: string) => {
      seen.push(value);
      if (value === 'a') debounced('b');
    }, 100);

    debounced('a');
    vi.advanceTimersByTime(100);
    expect(seen).toEqual(['a']);
    vi.advanceTimersByTime(100);
    expect(seen).toEqual(['a', 'b']);
  });

  it('keeps a call made while a flush runs', () => {
    const seen: string[] = [];
    const debounced = debounce((value: string) => {
      seen.push(value);
      if (value === 'a') debounced('b');
    }, 100);

    debounced('a');
    debounced.flush();
    vi.advanceTimersByTime(100);
    expect(seen).toEqual(['a', 'b']);
  });

  it('supports a zero millisecond delay', () => {
    const fn = vi.fn();
    const debounced = debounce(fn, 0);

    debounced('a');
    vi.advanceTimersByTime(0);
    expect(fn).toHaveBeenCalledWith('a');
  });
});

describe('runWithConcurrency', () => {
  const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 1));

  it('keeps the order of the items and the size of the pool', async () => {
    let active = 0;
    let most = 0;
    const result = await runWithConcurrency([30, 1, 10, 1], 2, async (ms, index) => {
      active += 1;
      most = Math.max(most, active);
      await new Promise((resolve) => setTimeout(resolve, ms));
      active -= 1;
      return `${index}:${ms}`;
    });

    expect(result).toEqual(['0:30', '1:1', '2:10', '3:1']);
    expect(most).toBe(2);
  });

  it('returns at once without items', async () => {
    const worker = vi.fn(() => Promise.resolve(1));
    expect(await runWithConcurrency([], 3, worker)).toEqual([]);
    expect(worker).not.toHaveBeenCalled();
  });

  it.each([0, -1, 0.5, Number.NaN])('runs one at a time for a pool of %p', async (concurrency) => {
    let active = 0;
    let most = 0;
    const result = await runWithConcurrency([1, 2, 3], concurrency, async (value) => {
      active += 1;
      most = Math.max(most, active);
      await tick();
      active -= 1;
      return value;
    });

    expect(result).toEqual([1, 2, 3]);
    expect(most).toBe(1);
  });

  it('starts no further item after a rejection', async () => {
    const started: number[] = [];
    const run = runWithConcurrency([0, 1, 2, 3, 4, 5], 2, async (value) => {
      started.push(value);
      await tick();
      if (value === 0) throw new Error('Upload failed');
    });

    await expect(run).rejects.toThrow('Upload failed');
    const atRejection = started.length;
    for (let index = 0; index < 10; index += 1) await tick();
    expect(started.length).toBe(atRejection);
    expect(started.length).toBeLessThan(6);
  });
});