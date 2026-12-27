/**
 * Which physical edge holds OS window controls in the WCO strip.
 * macOS traffic lights → left (`titlebar-area-x` inset); Windows caption
 * buttons → right (safe area ends before the window edge).
 */
export type WindowControlsEdge = 'left' | 'right';

export function measureTitlebarArea(): { x: number; width: number } {
  const el = document.createElement('div');
  el.setAttribute('aria-hidden', 'true');
  el.style.cssText =
    'position:fixed;visibility:hidden;pointer-events:none;left:env(titlebar-area-x,0px);width:env(titlebar-area-width,100%);top:0;height:1px';
  document.documentElement.appendChild(el);
  const x = el.offsetLeft;
  const width = el.offsetWidth;
  el.remove();
  return { x, width };
}

export function resolveWindowControlsEdge(
  titlebarX: number,
  titlebarWidth: number,
  windowWidth: number,
): WindowControlsEdge {
  if (titlebarX > 16) return 'left';
  if (titlebarX + titlebarWidth < windowWidth - 16) return 'right';
  // Ambiguous geometry — prefer clock on the left (typical Windows / Linux).
  return 'right';
}

let cachedEdge: WindowControlsEdge | null = null;

function readWindowControlsEdge(): WindowControlsEdge {
  const { x, width } = measureTitlebarArea();
  return resolveWindowControlsEdge(x, width, window.innerWidth);
}

/** Cached snapshot for `useSyncExternalStore` — remounts measure once until geometry changes. */
export function getWindowControlsEdge(): WindowControlsEdge {
  cachedEdge ??= readWindowControlsEdge();
  return cachedEdge;
}

/** Clears the cache so the next `getWindowControlsEdge` remeasures (tests). */
export function resetWindowControlsEdgeCache(): void {
  cachedEdge = null;
}

export function subscribeWindowControlsEdge(onChange: () => void) {
  const notify = () => {
    cachedEdge = readWindowControlsEdge();
    onChange();
  };
  const overlay = (navigator as Navigator & { windowControlsOverlay?: EventTarget }).windowControlsOverlay;
  window.addEventListener('resize', notify);
  // Chromium fires this when the WCO safe area changes without a window resize.
  overlay?.addEventListener('geometrychange', notify);
  return () => {
    window.removeEventListener('resize', notify);
    overlay?.removeEventListener('geometrychange', notify);
    resetWindowControlsEdgeCache();
  };
}
