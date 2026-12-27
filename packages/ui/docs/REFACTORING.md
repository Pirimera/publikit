# @publikit/ui Refactoring Notes

`@publikit/ui` is the L1 styled primitive package. It should not be converted
to the fully headless L2 model used by packages like `@publikit/navigationrail`.

## Current Direction

- Keep UI SDK primitives styled by default.
- Keep `@publikit/ui/styles.css` as the L1 styling contract.
- Add L2-inspired extension points only to Publikit custom atoms:
  `classNames`, `slots`, `labels`, and `data-slot`.
- Keep generic behavior in `@publikit/hooks` and framework-agnostic utilities in
  `@publikit/utils`.

## Completed For 1.0.0

- Custom atoms expose additive slot/class/label APIs where useful.
- Custom atoms expose stable `data-slot` attributes for CSS and tests.
- Package metadata and changelog now describe `1.0.0` as the initial release.
- Test infrastructure covers representative custom atom behavior.

## Keep Out Of Scope

- Do not remove the CSS export.
- Do not refactor all UI SDK primitives into `classNames` maps.
- Do not move L2 composite behavior into base.
- Do not make `@publikit/ui` a dependency of headless L2 packages.

## UI SDK Updates

- Follow [UI_SDK_UPDATES.md](./UI_SDK_UPDATES.md) when bumping UI SDK or adding a part under `src/parts/`.
- Do not add a local `lib/utils.ts`; keep `cn` on `@publikit/utils`.
