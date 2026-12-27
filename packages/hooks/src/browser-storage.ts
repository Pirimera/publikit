/**
 * The browser's storage, or `null` on a server and where the browser blocks it
 * (cookies turned off, a sandboxed frame). There even `typeof localStorage` throws.
 */
export function getBrowserStorage(kind: 'localStorage' | 'sessionStorage'): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window[kind];
  } catch {
    return null;
  }
}

/**
 * Calls `flush` when the page is hidden: closed, reloaded, left, or sent to the
 * background, where a phone may end it without another event. Effects do not
 * clean up then, so a debounced write would be lost.
 */
export function flushWhenHidden(flush: () => void): () => void {
  const handleVisibilityChange = () => {
    if (document.visibilityState === 'hidden') flush();
  };
  document.addEventListener('visibilitychange', handleVisibilityChange);
  return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
}
