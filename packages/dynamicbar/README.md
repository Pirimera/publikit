# @publikit/dynamicbar

Compact live chrome: glass capsule, clock / countdown chip, and an expandable panel. Driven by `@publikit/live-activity`; hosts supply i18n, the current section and the recent-pages list.

## Install

Install `@publikit/dynamicbar` from npm. Pin all direct Publikit dependencies to the same version.
With `@publikit/cli` installed, run `publikit styles dynamicbar` to list the CSS imports.

Section / recent-page icons are `DynamicBarIcon` (`className` only).

Import styles once (orbit border, label animations, panel morph). Unlayered animation classes honour `prefers-reduced-motion` in this stylesheet:

```css
@import "@publikit/dynamicbar/styles.css";
```

Brand / primary orbit gradients read `--tertiary` (and `--primary` / `--secondary`). Define them on `:root` / `.dark`, or import `@publikit/ui/palette.css` which includes tertiary.

## External packages

| Package | Installed by | License | Used for |
|---|---|---|---|
| `lucide-react` | The app | ISC | Icons of the clock, capsule and panel |
| `react` | The app | MIT | Runtime of the components |
| `react-dom` | The app | MIT | Peer of `@publikit/ui`, which this package draws with |

## Usage

```tsx
const { activities, peek, countdown, dismissPeek, pausePeek, resumePeek } = useLiveActivityPresenter();
const view = resolveDynamicBarView(peek, online, activities);
const capsuleRef = useRef<HTMLDivElement>(null);

<DynamicBarCapsule tone={dynamicBarViewTone(view)} panelOpen={open} capsuleRef={capsuleRef} label={t('dynamicBar')}>
  <DynamicBarCapsuleContent
    view={view}
    tone={dynamicBarViewTone(view)}
    section={{ key: appId, icon: AppIcon, label: appName }}
    capsuleRef={capsuleRef}
    open={open}
    onOpenChange={setOpen}
    locale={locale}
    activities={activities}
    countdown={countdown}
    recentPages={recentPages}
    currentPath={pathname}
    onNavigate={navigate}
    onDismissPeek={dismissPeek}
    onPausePeek={pausePeek}
    onResumePeek={resumePeek}
    labels={capsuleLabels}
    panelLabels={panelLabels}
  />
</DynamicBarCapsule>
```

## Layout and time

Give the capsule a bounded flex parent with `min-width: 0`. Inline actions keep their hit targets as the label shrinks. The popup fits the viewport and puts all sections in one scroll area. A standalone panel uses up to 70dvh. Set `--dynamicbar-body-height` on its parent to change that limit.

Pass both `onPausePeek` and `onResumePeek` from the same presenter. The open panel holds an incoming peek until it can be shown. The search field leaves focus management to the host. The popover restores focus to the current trigger on keyboard dismissal.

The server renders a time placeholder. The browser supplies the local clock, event time and elapsed duration after hydration. A countdown without `onOpen` displays information only. Invalid time values are omitted. The host owns recent-page storage, account isolation, route validation and navigation.

## Pieces

| Export | Role |
|--------|------|
| `DynamicBarCapsule` | Halo + orbit border + liquid glass pill (`tone`, `focused`, `density`, `panelOpen`, `label` → `<nav>`). The glass swells under the pointer and lights up when pressed. When `panelOpen`, the capsule holds still and its chrome hides under the panel, which grows from and shrinks back onto its rect. |
| `DynamicBarCapsuleContent` | Morphing label (peek / offline / activity / section), inline actions, panel popover, peek pause + live region. Open state hides the compact island (no duplicate content). |
| `DynamicBarClock` | Minute-aligned clock → countdown (`LIVE_COUNTDOWN_GRACE_MS` after start); `layout`: `overlay` \| `inline` |
| `DynamicBarPanel` | Expanded activities + recent pages; `expandPanel` focus mode hides recents |
| `DynamicBarPanelChrome` | Capsule halo + orbit border + liquid glass at panel size; put it inside a `dynamicBarPanelPopupClassName()` popup with `useDynamicBarPanelMorph(capsuleRef, align)` as its ref so it grows from the capsule |
| `resolveDynamicBarView`, `dynamicBarViewTone`, `dynamicBarViewKey` | `expandPanel` → peek → offline → top activity → section |
| `recordRecentPage`, `MAX_RECENT_PAGES` | Newest first, one entry per section key, at most 8 |
| `getWindowControlsEdge`, `subscribeWindowControlsEdge`, `measureTitlebarArea` | Cached WCO edge (`resize` + `geometrychange`) |
| `ActivityAvatar`, `ActivityActionButton`, `ElapsedTime`, `ToneDot`, `ToneIcon` | Parts for custom presenters |
| `DEFAULT_DYNAMIC_BAR_*_LABELS` | English copy defaults |

The glass of the capsule and of the panel shell is drawn in WebGL2 by `@publikit/liquid-glass`: it frosts what lies behind and leaves the capsule's own label and chrome and the open panel out (`data-dynamicbar-capsule`, `.dynamicbar-panel-popup`). Its tint is `--background` as the page defines it on `:root` / `.dark`. Without WebGL2 both keep their CSS glass; no fallback is needed in the host. The panel pictures the page when it opens: what changes behind an open panel, other than by scrolling, shows when it is opened again.

WCO window-strip layout stays in the host (drag regions, `env(titlebar-area-*)`).
