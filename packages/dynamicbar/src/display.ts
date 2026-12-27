import { useSyncExternalStore } from 'react';
import { parseLiveInstant } from '@publikit/live-activity';

const subscribe = () => () => undefined;
const client = () => true;
const server = () => false;

/** The server cannot know the reader's clock or time zone. */
export function useLocalTimeReady() {
  return useSyncExternalStore(subscribe, client, server);
}

export function validInstant(value: string | number | undefined) {
  return value !== undefined && Number.isFinite(parseLiveInstant(value));
}

export function displayProgress(value?: number) {
  return value !== undefined && Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : undefined;
}
