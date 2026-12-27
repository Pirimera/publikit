# Dynamic Bar

Product-agnostic UI for a single live-activity presenter.

- **Capsule** — presentational chrome; children are host-composed (nav, activity row, reload). Pass `panelOpen` so the capsule holds still (no hover scale or dim) and hides its chrome while it grows into the panel and back (`DynamicBarPanelChrome` + `useDynamicBarPanelMorph`, wired by `DynamicBarCapsuleContent`).
- **Clock** — opposite OS window controls when `layout="overlay"`; pass translated `labels`. Shares `LIVE_COUNTDOWN_GRACE_MS` with `@publikit/live-activity`. The browser fills local times after hydration. Inline chips skip window geometry subscriptions.
- **Panel** — receives already-labeled recent pages; no router or i18n inside the package. `expandPanel` focus mode hides recents and the next-event block (the host controls focus). Open state replaces the compact island (no stacked duplicate activity chrome).

The whole panel scrolls together when space is short. Pass the live presenter's pause and resume callbacks as a pair to keep a hidden peek pending while the panel is open. See [layout and time](../README.md#layout-and-time).

CSS (`styles.css`) defines `--dynamicbar-angle`, `animate-dynamicbar-*` utilities, panel morph, and reduced-motion overrides. Orbit gradients expect `--tertiary` on the theme.
