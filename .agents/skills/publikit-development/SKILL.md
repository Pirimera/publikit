---
name: publikit-development
description: Maintain the Publikit library and CLI in this source repository. Use for component and UI SDK changes, package exports, public types, catalog examples, tests and release archives. Consumer projects use the installed publikit skill.
---

# Develop Publikit

Start with [architecture](../../../ARCHITECTURE.md) and [development](../../../docs/development.md). Identify the owning package, its manifest, public entries, closest implementation, tests and catalog entries. Follow the workspace's pinned versions.

## Choose the owner

- Keep product state, routing, permissions, translations and storage in the host. Pass data, callbacks, adapters or render slots across the public boundary. Views own layout and selection. Put reusable visual variants in UI.
- Use `packages/ui/src/parts/<name>` for a part family and `packages/ui/src/components/<name>` for composed UI. Give each unit an `index.ts` and import siblings through that entry. Parts cannot import components. Reserve primitive for a UI SDK `definePrimitive` definition.
- For SDK work read [ui-sdk](../ui-sdk/SKILL.md), the installed component pages under `packages/ui/node_modules/@ui-sdk/react/docs` and the [migration notes](../../../packages/ui/docs/UI_SDK_MIGRATION.md). Look for an SDK behavior before building one. Use component subpaths, `renderElement` and `mergeProps` for composed rendering. Preserve refs, events, ARIA, focus and slots. Keep default SDK CSS out of hosts.
- Use Tailwind, `cn` and existing variant conventions. Style state with bracket selectors such as `data-[open]:`. Resolve built-in labels through `useUiLabels()` with caller overrides first.

## Change the public contract deliberately

Check existing consumers before changing an export, prop, data attribute or keyboard behavior. Prefer additive public APIs. For intentional breaking changes describe the migration and update affected examples and consumers. Review export maps, named prop types, API snapshots, declarations and peer dependencies together. Keep internal types out of emitted declarations.

Update the matching catalog demo, API guidance, documentation and tests. Follow [Contributing](../../../CONTRIBUTING.md) for the change note. For an SDK upgrade follow [UI SDK updates](../../../packages/ui/docs/UI_SDK_UPDATES.md), check a single shared core and synchronize the upstream skill and license with the pinned core.

## Verify as a maintainer and as a consumer

- Run the repository checks in [AGENTS.md](../../../AGENTS.md) and a targeted regression test. Use `installUiSdkDomStubs()` from `@publikit/ui/testing` in DOM fixtures. For UI changes verify keyboard and pointer input, accessible names, focus return, placement, stacking, themes, RTL and narrow screens in the browser.
- For public changes follow the [release rehearsal](../../../docs/release.md). Install the same archives with npm, pnpm and Bun outside the workspace. Resolve imports from installed packages without aliases. Compile a minimal consumer importing only the changed public entry. Type-only exports and module augmentations must remain reachable from that entry, even if workspace tests pass. Exercise both valid calls and invalid inputs.
- Check installed CLI results, copied example files, stylesheet order and the host's production build. For CLI skill changes run install, check and update against installed archives. Inspect the archive for unintended developer instructions and private paths. Preserve failing reproductions. Obtain approval before external reporting or publication.
