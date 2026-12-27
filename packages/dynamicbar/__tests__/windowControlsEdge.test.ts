import { afterEach, describe, expect, it, vi } from 'bun:test';
import {
  getWindowControlsEdge,
  resetWindowControlsEdgeCache,
  resolveWindowControlsEdge,
  subscribeWindowControlsEdge,
} from '../src/windowControlsEdge';

describe('resolveWindowControlsEdge', () => {
  it('treats a left titlebar inset as macOS-style controls', () => {
    expect(resolveWindowControlsEdge(78, 1200, 1280)).toBe('left');
  });

  it('treats a shortened titlebar as Windows-style controls on the right', () => {
    expect(resolveWindowControlsEdge(0, 1140, 1280)).toBe('right');
  });

  it('defaults to right-edge controls when the safe area spans the window', () => {
    expect(resolveWindowControlsEdge(0, 1280, 1280)).toBe('right');
  });
});

describe('getWindowControlsEdge cache', () => {
  afterEach(() => {
    resetWindowControlsEdgeCache();
    vi.restoreAllMocks();
  });

  it('subscribes to geometry changes on the overlay and stops after cleanup', () => {
    const overlay = new EventTarget();
    const original = Object.getOwnPropertyDescriptor(navigator, 'windowControlsOverlay');
    Object.defineProperty(navigator, 'windowControlsOverlay', { configurable: true, value: overlay });
    const listener = vi.fn();
    const unsubscribe = subscribeWindowControlsEdge(listener);
    try {
      overlay.dispatchEvent(new Event('geometrychange'));
      unsubscribe();
      overlay.dispatchEvent(new Event('geometrychange'));
      expect(listener).toHaveBeenCalledTimes(1);
    } finally {
      unsubscribe();
      if (original) Object.defineProperty(navigator, 'windowControlsOverlay', original);
      else Reflect.deleteProperty(navigator, 'windowControlsOverlay');
    }
  });

  it('measures once and reuses the cached edge until geometry changes', () => {
    const append = vi.spyOn(document.documentElement, 'appendChild');
    expect(getWindowControlsEdge()).toBe('right');
    expect(getWindowControlsEdge()).toBe('right');
    expect(append).toHaveBeenCalledTimes(1);

    const listener = vi.fn();
    const unsubscribe = subscribeWindowControlsEdge(listener);
    window.dispatchEvent(new Event('resize'));
    expect(listener).toHaveBeenCalledTimes(1);
    expect(append.mock.calls.length).toBeGreaterThan(1);
    unsubscribe();
  });
});
