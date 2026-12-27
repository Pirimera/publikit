import '../../tests/dom';
import { installUiSdkDomStubs } from '@publikit/ui/testing';

installUiSdkDomStubs();

// jsdom has no ResizeObserver; resizable panels and scroll areas need one.
class ResizeObserverStub {
  observe = () => undefined;
  unobserve = () => undefined;
  disconnect = () => undefined;
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;
