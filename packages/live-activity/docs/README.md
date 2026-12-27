# Live activity

Product-agnostic publish/subscribe for compact live chrome.

| Concept | API |
|---------|-----|
| Ongoing work | `useLiveActivity` |
| Next event | `useLiveCountdown` |
| Short announcement | `useLiveActivityPeek` |
| Sole UI consumer | `useLiveActivityPresenter` |
| Presenter mounted? | `useHasLiveActivityPresenter` |

Keep a single `LiveActivityProvider` and `Toaster` above the router. Pass a stable account identifier as `scopeKey`. Changing it drops the old queue and disables callbacks from the previous scope. Consumers control which activities and countdowns they publish in the new scope.

The Dynamic Bar chooses the highest priority panel request, then a peek, offline status, ongoing work or idle content. Equal priorities keep their original order.

While an `expandPanel` activity is present, peeks stay in the queue with the timer paused. Hover/focus on the visible peek calls `pausePeek` / `resumePeek`.

Hosts own copy and navigation; this package only carries already-translated strings and callbacks. Icons are `LiveActivityIcon` (`className` only) — not tied to Lucide.
