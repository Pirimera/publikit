# @publikit/live-activity

An app-wide store for live activity. Owners publish ongoing work, short peeks, and countdowns; one presenter (e.g. `@publikit/dynamicbar`) renders them. Peeks fall back to a toast (`@publikit/ui/toast`; mount its `Toaster`) when no presenter is mounted.

## Install

Install `@publikit/live-activity` from npm. Pin all direct Publikit dependencies to the same version.
With `@publikit/cli` installed, run `publikit styles live-activity` to list the CSS imports.

Depends on `@publikit/ui` (toast fallback). Icons are any component that accepts `className` (Lucide works; no Lucide peer).

## External packages

| Package | Installed by | License | Used for |
|---|---|---|---|
| `react` | The app | MIT | Provider and hooks |
| `react-dom` | The app | MIT | Peer of `@publikit/ui`, which this package draws with |

## Contract

| Rule | Detail |
|------|--------|
| Sole presenter | Mount `useLiveActivityPresenter` once. A second mount logs a warning. |
| Peek fallback | Mount one `Toaster`. With no presenter, peeks become toasts. Replacing a presenter in one commit keeps its queue available to the replacement. |
| Session boundary | Change `scopeKey` when switching accounts or signing out. This discards pending peeks, dismisses owned toasts and disables old send callbacks. Mounted publishers publish their current inputs again. Clear private inputs when switching accounts. Without a provider, fallback toasts have no session cleanup. |
| Priority | Higher `LIVE_ACTIVITY_PRIORITY` wins the compact slot; equal priority keeps publish order. |
| Updates | Each publisher owns a value while mounted and non-null. For a shared `id`, the last changed value wins. Removing it restores the previous owner. Updates preserve order. |
| `expandPanel` | Presenter opens its panel; peeks stay queued with the timer paused until it clears. |
| Peek timing | 5s default. Same `id` re-show resets the timer. Pause on hover and focus via `pausePeek` / `resumePeek`. Key the trigger by peek id. At most five peeks are held, including the visible one. Overflow drops the oldest waiting peek. |
| Countdown grace | Stays in the snapshot for `LIVE_COUNTDOWN_GRACE_MS` (5 min) after `startsAt`, then drops. |

## Usage

```tsx
import { Toaster } from '@publikit/ui/toast';
import {
  LiveActivityProvider,
  LIVE_ACTIVITY_PRIORITY,
  useLiveActivity,
  useLiveActivityPeek,
  useLiveActivityPresenter,
  useLiveCountdown,
} from '@publikit/live-activity';

// Root
<LiveActivityProvider scopeKey={account?.id}>
  <Toaster />
  {children}
</LiveActivityProvider>

// Publisher: shown while mounted and non-null. Memoize the object.
const activity = useMemo(
  () => ({ id: 'upload', priority: LIVE_ACTIVITY_PRIORITY.normal, tone: 'primary', icon: Upload, title, progress }),
  [title, progress],
);
useLiveActivity(activity);

// Next scheduled event (earliest start still within the grace period or in the future)
useLiveCountdown(nextEvent ? { id: nextEvent.id, title: nextEvent.title, startsAt: nextEvent.startsAt } : null);

// Peek (toast if no presenter)
const send = useLiveActivityPeek();
const announce = () => send({ id, tone, icon, title, body });

// Presenter (mount once)
const { activities, peek, countdown, dismissPeek, pausePeek, resumePeek } = useLiveActivityPresenter();
```

Publishers pass already-translated strings and callbacks (`onOpen`, up to two `actions`). `since` and `startsAt` accept an ISO string or epoch ms.

Also exported: `useHasLiveActivityPresenter()`, `PeekToastCard`, `parseLiveInstant`, and `LiveActivityIcon`.

## Docs

See [`docs/README.md`](./docs/README.md).
