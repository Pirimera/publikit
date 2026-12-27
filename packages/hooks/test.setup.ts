import '../../tests/dom';
import { beforeEach, vi } from 'bun:test';

beforeEach(() => {
  class ResizeObserverMock {
    observe = vi.fn();
    disconnect = vi.fn();
    unobserve = vi.fn();
  }

  globalThis.ResizeObserver = ResizeObserverMock as unknown as typeof ResizeObserver;
});
