/**
 * Live activities: app-wide "something is happening" state (calls, uploads,
 * broadcasts, updates, peeks, next event) published by owners and rendered by
 * one presenter — typically `@publikit/dynamicbar` — with a toast fallback for peeks.
 */
export { LiveActivityProvider } from './context';
export {
  useHasLiveActivityPresenter,
  useLiveActivity,
  useLiveActivityPeek,
  useLiveActivityPresenter,
  useLiveCountdown,
} from './hooks';
export type { LiveActivityPresenterApi } from './hooks';
export { PeekToastCard } from './PeekToastCard';
export { LIVE_ACTIVITY_PRIORITY, LIVE_COUNTDOWN_GRACE_MS, parseLiveInstant } from './types';
export type {
  LiveActivity,
  LiveActivityAction,
  LiveActivityIcon,
  LiveActivityPeek,
  LiveActivitySnapshot,
  LiveActivityTone,
  LiveCountdown,
} from './types';
