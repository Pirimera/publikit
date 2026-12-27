# UI SDK update guide

`@publikit/ui` styles [UI SDK](https://ui-sdk.dev) (`@ui-sdk/core` + `@ui-sdk/react`) components and parts. UI SDK owns behaviour, keyboard, focus and ARIA; this package owns the look (Tailwind classes, Publikit variants), the `UiLabels` names and the public export names. Parts live in `src/parts/{name}/`; components live in `src/components/{name}/` (layout: [README](../README.md#folder-layout)). Terms: [the Publikit README](../../../README.md#terms).

Maps (parts, `data-slot`, state attributes, CSS variables) and per-component gotchas: [UI_SDK_MIGRATION.md](./UI_SDK_MIGRATION.md).

## Version policy

- `@ui-sdk/core` and `@ui-sdk/react` are pinned **exactly** to the same `0.1.0-beta.N` in [the package manifest](../package.json). One shared core copy is required.
- Apps and other packages do not depend on `@ui-sdk/*`; they import from `@publikit/ui`. Sibling packages that use UI SDK directly (colorpicker, activity, views, timeline) pin the same version.
- Bun’s `minimumReleaseAge` applies. Never add an exclude for UI SDK.

## Bump procedure

1. Read the release notes for every version between the pin and the target.
2. Bump both packages to the same version in one dedicated commit (no feature work in it), then run `bun install`.
3. Review the upstream skill in `@ui-sdk/core/skills/ui-sdk`. Sync its files and the core license with the [maintainer copy](../../../.agents/skills/ui-sdk/SKILL.md). Run `bun run test:contracts` to compare them with the locked installation. Keep local wrapper rules separate.
4. Read the changed component pages under `node_modules/@ui-sdk/react/docs/components/` for the parts we wrap.
5. Run `bun run typecheck` and `bun run test` in UI, the website and each affected package. Run the repository lint checks.
6. Browser pass in EN and AR (RTL): a select and a menu inside a dialog, a toast over a modal, an ExpandableDrawer open/expand, a date picker, a folder tree. jsdom has no top layer or placement.
7. Re-check the open upstream issues listed in `UI_SDK_MIGRATION.md`; drop a recorded gap only once the fix ships in the pinned version.
8. After changing a package's `exports`, run `bun run test:contracts` and `bun run pack:local` from the Publikit directory.

## Adding a part

There is no CLI. Read `node_modules/@ui-sdk/react/docs/llms.txt`, then the component page, and write the wrapper by hand:

- Import parts from the component subpath (`@ui-sdk/react/select`), never the root barrel.
- Export `XProps = React.ComponentProps<typeof UiSdkPart>`; inferred types leak `RenderProp` / `PartProps`.
- Never set `data-slot` on a UI SDK part; style state with bracket variants (`data-[open]:`, `data-[selected]:`).
- Built-in names (close, clear, increment…) come from `useUiLabels()`. Take a caller's `aria-label` first: `aria-label={ariaLabel ?? fallback}`.
- Composition is the `render` prop (`<PopoverTrigger render={<Button />} />`). Plain wrappers with a `render` prop use `renderElement` + `mergeProps` from `@ui-sdk/react/primitive`.
- Something UI SDK does not ship: write a primitive from `@ui-sdk/core` behaviours in `{name}-primitive.ts` and its parts with `createParts`.
- Create `src/parts/{name}/` with `{name}.tsx` and an `index.ts` that lists the public parts and prop types, then add `export * from './parts/{name}';` to `src/index.ts` and accept the new names in `__tests__/public-api.snapshot.txt`.
- Add `{name}.test.tsx` next to the part with `installUiSdkDomStubs()` from `@publikit/ui/testing`, and a [component example](../../../apps/web/README.md#writing-a-demo).

## `cn` and `@publikit/utils`

`cn` comes from `@publikit/utils`, which re-exports the `cn` package. Do not add a local `lib/utils.ts`.

## Styles

The host's stylesheet starts with `@layer ui-sdk, theme, base, publikit, components, utilities;` ([README](../README.md#styles-tailwind-v4)), so the runtime CSS UI SDK injects loses to every Publikit layer; `@ui-sdk/core/web.css` is not imported. `src/styles/utilities.css` (export `@publikit/ui/utilities.css`) holds the `scroll-fade`, `shimmer` and `no-scrollbar` utilities, vendored from shadcn/ui 4.22.0 under MIT; keep its license header when editing. State variants use the bracket form (`data-[open]:`, `data-[orientation=vertical]:`); there are no custom `data-*` variants.
