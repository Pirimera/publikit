import { afterEach, describe, expect, it, vi } from 'bun:test';
import { act, renderHook } from '@testing-library/react';
import { useAutosave } from './useAutosave';

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
}

describe('useAutosave', () => {
  afterEach(() => {
    vi.useRealTimers();
    Reflect.deleteProperty(document, 'visibilityState');
  });

  it('debounced save writes the latest pending payload', async () => {
    const save = vi.fn().mockResolvedValue(true);
    const onSchedule = vi.fn();
    const { result } = renderHook(() => useAutosave({ save, onSchedule, delayMs: 2000 }));

    vi.useFakeTimers();
    act(() => {
      result.current.schedule({ n: 1 });
      result.current.schedule({ n: 2 });
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith({ n: 2 });
    expect(onSchedule).toHaveBeenCalledTimes(2);
  });

  it('flush writes immediately and clears the timer', async () => {
    const save = vi.fn().mockResolvedValue(true);
    const { result } = renderHook(() =>
      useAutosave({ save, onSchedule: vi.fn(), delayMs: 2000 }),
    );

    vi.useFakeTimers();
    act(() => {
      result.current.schedule({ n: 1 });
    });

    await act(async () => {
      await result.current.flush();
    });

    expect(save).toHaveBeenCalledTimes(1);
    await act(async () => {
      await vi.runAllTimersAsync();
    });
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('writes pending autosave when the tab is hidden', async () => {
    const save = vi.fn().mockResolvedValue(true);
    const { result } = renderHook(() =>
      useAutosave({ save, onSchedule: vi.fn(), delayMs: 2000 }),
    );

    vi.useFakeTimers();
    act(() => {
      result.current.schedule({ n: 1 });
    });

    setVisibility('hidden');
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10);
    });

    expect(save).toHaveBeenCalledTimes(1);
  });

  it('still runs onSchedule when remote save is disabled', () => {
    const save = vi.fn().mockResolvedValue(true);
    const onSchedule = vi.fn();
    const { result } = renderHook(() =>
      useAutosave({ save, onSchedule, enabled: false, delayMs: 2000 }),
    );

    act(() => {
      result.current.schedule({ n: 1 });
    });

    expect(onSchedule).toHaveBeenCalledWith({ n: 1 });
    expect(result.current.hasPending()).toBe(false);
  });
});
