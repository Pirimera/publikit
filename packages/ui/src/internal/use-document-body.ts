import { useSyncExternalStore } from 'react';

const subscribe = () => () => undefined;

/** `document.body` once React has attached, `null` on the server and while hydrating. Popups that render into it stay out of the server's HTML. */
export function useDocumentBody(): HTMLElement | null {
  return useSyncExternalStore<HTMLElement | null>(subscribe, () => document.body, () => null);
}