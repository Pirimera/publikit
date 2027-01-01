# Changelog

## 2.2.0

### Patch Changes

- Updated dependencies [f72d254]
  - @publikit/ui@2.2.0
  - @publikit/live-activity@2.2.0
  - @publikit/hooks@2.2.0
  - @publikit/liquid-glass@2.2.0
  - @publikit/utils@2.2.0

## 2.1.0

### Patch Changes

- Updated dependencies [baa3c83]
  - @publikit/ui@2.1.0
  - @publikit/live-activity@2.1.0
  - @publikit/hooks@2.1.0
  - @publikit/liquid-glass@2.1.0
  - @publikit/utils@2.1.0

## 2.0.0

### Patch Changes

- 680e107: Review the 2.x migration guide in `docs/migration.md` inside the installed package. The README lists exact install commands, peer versions and any required Tailwind imports.
- 5639269: Link each package to its source directory, README and shared issue tracker in Pirimera/publikit. Catalogs record the checkout commit.
- Updated dependencies [680e107, 5639269]
  - @publikit/hooks@2.0.0
  - @publikit/liquid-glass@2.0.0
  - @publikit/live-activity@2.0.0
  - @publikit/ui@2.0.0
  - @publikit/utils@2.0.0

## 2.0 migration notes

These notes describe changes in the source tree before the first coordinated 2.x release. See the [migration guide](../../docs/migration.md) for upgrade steps.

- Keep capsule actions reachable as labels shrink. Fit the whole panel to available space and measure its animation origin after collision handling.
- Hold covered peeks and restore focus to the active trigger. Preserve focus in inline panels and ignore Enter during input composition.
- Defer local time until hydration, skip invalid dates, clamp progress and render read-only countdowns without buttons.
- Listen to the Window Controls Overlay for geometry changes. Improve clock contrast and reduced-motion progress updates.

- The countdown chip is named by what it shows (`25m Design review`). Its tooltip has the start time.
- Peer `lucide-react` 1.
- The capsule's pill and the expanded panel's shell are liquid glass (`GlassLayer` from `@publikit/liquid-glass`, one setup in `src/glass.ts`): the page behind frosted under the `background` tint, bent at a rim that stays the capsule's as the shell grows. The glass draws no rim light and no shadow of its own: the orbiting border is the only edge (its resting arc is a faint tone now, no longer transparent), and the drop shadow sits on a layer under the glass (the capsule's former inset top highlight is gone). The former CSS glass (`bg-background/85` + backdrop blur) is the look before the first frame and without WebGL2. The shell pictures the page once per opening, with room to grow into. New dependency: `@publikit/liquid-glass`.
- **Breaking:** `dynamicBarPanelSurfaceClassName` is replaced by `dynamicBarPanelGlowClassName` (drop shadow and tone glow only, on a layer under the glass).
- The capsule grows into the panel (Dynamic Island): new `DynamicBarPanelChrome` carries the capsule halo, orbiting border and glass; its shell springs out from the measured capsule rect (`useDynamicBarPanelMorph`, `--dynamicbar-from-*` insets) and shrinks back on close, so border and pill radius stay true throughout. Closing is the exact reverse: the capsule never moves (label/actions stay mounted but hidden and `inert`, so its width holds); its chrome hides under the open panel and returns the instant the shell lands on it (`.dynamicbar-capsule-chrome`); both orbits share the document-timeline phase (`syncDynamicBarOrbitPhase`); the popup drops only after that handover.
- **Breaking:** `dynamicBarPanelPopupClassName(className?)` drops `tone` and `anchor` (alignment comes from the morph hook); `dynamicBarPanelSurfaceClassName` no longer includes a border.
- Honour `prefers-reduced-motion` for unlayered orbit/label/progress animations.
- Theme-safe overlays (`foreground/*` instead of `white/*`); document `--tertiary` for brand/primary orbits.
- Panel a11y: focus ring on openable rows, non-button body without `onOpen`, progress `sr-only`.
- Capsule peeks: `onPausePeek` / `onResumePeek` + polite live region (from live-activity work).
- Align countdown grace with `@publikit/live-activity` (`LIVE_COUNTDOWN_GRACE_MS`).
- Cache `getWindowControlsEdge` and listen for `geometrychange`.
- Generic `DynamicBarIcon`; fix `repository.directory` / `homepage` paths.
- Component tests (capsule, panel, clock) + axe; added peek-pause and light-theme stories.

## 0.1.0-beta.0

- Extracted reusable title bar components into a standalone package.
