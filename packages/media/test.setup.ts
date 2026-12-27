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

/**
 * jsdom returns plain arrays for a media element's `audioTracks` / `videoTracks` /
 * `textTracks`; browsers return track lists, which are event targets. The video
 * player listens on them, so give every element stable, empty lists that are.
 */
class EmptyTrackList extends EventTarget {
  readonly length = 0;
  onaddtrack = null;
  onremovetrack = null;
  onchange = null;
  getTrackById() {
    return null;
  }
  [Symbol.iterator]() {
    return [][Symbol.iterator]();
  }
}
for (const key of ['audioTracks', 'videoTracks', 'textTracks'] as const) {
  const lists = new WeakMap<HTMLMediaElement, EmptyTrackList>();
  Object.defineProperty(HTMLMediaElement.prototype, key, {
    configurable: true,
    get(this: HTMLMediaElement) {
      let list = lists.get(this);
      if (!list) {
        list = new EmptyTrackList();
        lists.set(this, list);
      }
      return list;
    },
  });
}
