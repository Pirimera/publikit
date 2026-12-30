# Publikit

React components, agent tools and data-driven views maintained by Pirimera.
Publikit builds on [UI SDK](https://ui-sdk.dev) for interaction, keyboard
navigation, focus and ARIA. The host supplies its own data, access rules and
services.

## Project and licenses

Read [Governance](./GOVERNANCE.md), the [roadmap](./ROADMAP.md) and
[release review](./docs/release.md). [Repository instructions](./AGENTS.md)
cover development agents.

- **Code** · The [MIT license](./LICENSE) covers the libraries, CLI, tools,
  [website](./apps/web/LICENSE) and [Field Journal](./examples/field-journal/LICENSE).
  Code examples can be copied under MIT. Keep applicable third-party notices.
- **Documentation** · Original prose is available under
  [CC BY 4.0](./LICENSE-DOCS.md).
- **Brand** · The name, logos and design files have separate
  [usage guidelines](./brand/USAGE.md).
- **Community** · Read the [contribution guide](./CONTRIBUTING.md),
  [code of conduct](./CODE_OF_CONDUCT.md) and [security policy](./SECURITY.md).
- **External packages** · The [dependency guide](./docs/dependencies.md) lists
  every third-party package, its license and why it is used.
- **Architecture** · See the [repository design](./ARCHITECTURE.md) for package
  boundaries, catalog generation and release checks.

The [source repository](https://github.com/Pirimera/publikit) is public.
20 of the 21 packages are available on npm. `gridlayout` arrives with the next release. See the [2.x migration guide](./docs/migration.md) and [maintenance checks](./docs/maintenance.md).

## Get started

Use Node 24 or newer and your project's package manager. Apps consuming the
packages can use npm, pnpm or Bun. This repository uses Bun for development.

The commands below install the stable 2.0.0 release. Keep direct Publikit
dependencies on one exact version. Start with a React app that meets the
[UI peer requirements](./packages/ui/package.json). The CLI is optional.

| Manager | Add the UI | Add the local CLI | Check your setup |
| --- | --- | --- | --- |
| npm | `npm install --save-exact @publikit/ui@2.0.0` | `npm install -D --save-exact @publikit/cli@2.0.0` | `npm exec --offline --no -- publikit doctor --json` |
| pnpm | `pnpm add --save-exact @publikit/ui@2.0.0` | `pnpm add -D --save-exact @publikit/cli@2.0.0` | `pnpm exec publikit doctor --json` |
| Bun | `bun add --exact @publikit/ui@2.0.0` | `bun add -D --exact @publikit/cli@2.0.0` | `bun run publikit doctor --json` |

1. **Explore the UI.** Run `bun run dev` in [apps/web](./apps/web/README.md)
   with dependencies installed. Visit [localhost:6622](http://localhost:6622)
   for live examples and copyable code.
2. **Use a package.** Install the package from npm and declare any other
   Publikit packages you import directly. Check the package README for peer dependencies.
3. **Set up styles.** Start with [`@publikit/ui`](./packages/ui/README.md) for shared
   parts and components. Its [Tailwind v4 setup](./packages/ui/README.md#styles-tailwind-v4)
   covers the CSS imports, theme tokens and source scanning.

Upgrading an existing project? Follow the [2.x migration guide](./docs/migration.md) for import changes, Tailwind setup, component replacements and rollback.

## Packages

| Package | What it holds |
|---------|---------------|
| [`ui`](./packages/ui) | Shared parts, composed components, theme CSS and `UiLabels` |
| [`hooks`](./packages/hooks), [`utils`](./packages/utils) | Generic hooks; framework-agnostic helpers (`cn`) |
| [`views`](./packages/views) | Card, list, board, inbox, activity, calendar and table layouts with keyboard navigation and selection |
| [`generative`](./packages/generative) | Read-only reports from host data and a versioned JSON schema. Try [Generate](http://localhost:6622/examples/generate/) on the local website. |
| [`media`](./packages/media) | Content cards, content detail, multi-media preview and video players |
| [`filtersbar`](./packages/filtersbar), [`rulebuilder`](./packages/rulebuilder) | Filter bar; rule builder for filters and queries |
| [`gridlayout`](./packages/gridlayout) | Grid of items people move and resize, with keyboard controls |
| [`timeline`](./packages/timeline) | Day-based timeline grid |
| [`activity`](./packages/activity) | Activity and comment timeline with a composer |
| [`block-editor`](./packages/block-editor) | TipTap block editor; hosts inject packs and services |
| [`navigationrail`](./packages/navigationrail), [`bottomnavigation`](./packages/bottomnavigation) | Desktop rail; mobile bottom bar |
| [`dynamicbar`](./packages/dynamicbar), [`live-activity`](./packages/live-activity) | Live chrome; the bus it reads |
| [`liquid-glass`](./packages/liquid-glass) | WebGL2 glass surface (vendored Liquid Glass UI engine) |
| [`colorpicker`](./packages/colorpicker), [`imagepicker`](./packages/imagepicker), [`filebrowser`](./packages/filebrowser) | Pickers and a file browser panel |
| [`brand`](./brand) | Brand assets (files, not a package) |
| [`cli`](./packages/cli/README.md) | Offline catalog, recipes, stylesheet generation, diagnostics and verification |
| [Website](./apps/web) | Private `@publikit/web` workspace for the product site, documentation and live examples |

## Terms

The terms follow UI SDK's, so its documentation reads the same as ours. One
word, one meaning.

| Term | What it is | Where it lives | Example |
|------|------------|----------------|---------|
| **behavior** | One interaction building block from UI SDK Core: a keyboard model, focus, a drag, a popup. | `@ui-sdk/core` | `createRovingFocus`, `createReorder`, `createSpans` |
| **primitive** | A `definePrimitive` definition: behaviors, state and slots together, with no React. Internal to its package, never exported. | `*-primitive.ts` next to its parts | `sortableList` in `sortable-list-primitive.ts` |
| **slot** | A named role inside a primitive or a UI SDK component, which a part renders. UI SDK marks it with `data-slot`. | inside the primitive | `root`, `item`, `handle` |
| **part** | A React building block that renders one slot or a plain element. New parts accept element props, `className` and `render` for composition. Existing plain parts such as `Card` may only accept native element props. | `@publikit/ui` `src/parts/{name}/`, or the package that owns the primitive | `SortableList`, `SortableListItem`, `SortableListHandle`, `Button` |
| **component** | Parts put together in a set layout, with its own props for the common case: `labels`, `classNames`, `slots`. | `@publikit/ui` `src/components/{name}/`, or a package | `TagInput`, `ExpandableDrawer` |
| **package** | A `@publikit/*` package for one area, with its own README. | `packages/{name}/` | `@publikit/filtersbar`, `@publikit/views` |

Applications pass translations, route state, data and actions through the
public API. Keep these adapters alongside the application that owns them.

### Words that look alike

- **slot** and the **`slots` prop** are different things. A slot is a UI SDK
  role (`data-slot="handle"`). The `slots` prop of a component replaces
  content it draws itself, such as an icon (`slots.tagRemoveIcon`).
- **`data-slot`** on a UI SDK part comes from UI SDK; do not override it.
  A plain element such as `Card` may carry its own.
- **block** is editor and CMS content only (`@publikit/block-editor`). It is
  not a UI layer, unlike in shadcn.
- **primitive** never means "a small component". A `Button` is a part.

## Contributing

### Building a part or component

Choose the lowest layer that solves the problem:

1. **A UI SDK component does it.** Style its parts in `@publikit/ui`
   `src/parts/{name}/`, one folder per family, whose `index.ts` exports only
   the parts and their prop types.
2. **UI SDK has the behaviors but no matching component.** Compose a primitive
   in `{name}-primitive.ts` and turn its slots into parts with `createParts`.
   If one part needs React logic, use `usePrimitive` on the root or `usePart`
   on the child without forking the primitive.
3. **A part only renders a plain element.** Use `renderElement` and `PartProps`
   from `@ui-sdk/react/primitive` to support `render`, and combine your props
   with the caller's through `mergeProps`.
4. **Hosts keep building the same layout from the parts.** Add a composed
   component next to them and keep the parts exported.

Use UI SDK's interaction logic wherever it fits. If UI SDK has no behavior
for an interaction, implement it locally, document the gap in the package README
and consider proposing it upstream. For example, [Timeline](./packages/timeline/README.md#interaction)
uses UI SDK for moving and resizing bars and handles keyboard creation locally.

### Names and composition

- A primitive is camelCase and named after its root: `sortableList`,
  `selectableRows`, `timelineChart`.
- A root part takes the family name, and child parts add the slot name in
  PascalCase: `SortableList`, `SortableListItem`, `SortableListHandle`. UI SDK's
  own examples call the root `RatingRoot`; Publikit drops `Root`.
- A component is named for what it is, not how it is built: `TagInput`, not
  `TagInputParts`.
- Compose parts with `render`, for example
  `<PopoverTrigger render={<Button />} />`. There is no `asChild`.

### Demos

Add a [component example](./apps/web/README.md#writing-a-demo) when you export a
visual component. From the Publikit directory, check that every visual export has a demo and each story mounts.

```bash
bun run --cwd apps/web test
```

## Field journal

[Try the journal](http://localhost:6622/examples/field-journal/) on the website. Filter six
essays through the agent and switch the order of the reading time and list in
the generated report. Both reflect the same records. The [standalone Vite
example](./examples/field-journal/README.md) includes English, Turkish and Arabic.
Build the website, then run `node scripts/test-journal.mjs` to compare the workspace, website and
an isolated npm installation against the same browser assertions.

## Coding with an agent

Run commands from the package that directly declares `@publikit/cli`. Use the
local launcher shown above in place of `publikit` in the examples below.
In a consuming project, use the [installed CLI](./packages/cli/README.md) and the
[Publikit skill](./skills/publikit/SKILL.md). Search the installed release
with `publikit search "filtered list" --json`. Read the selected files with
`publikit recipe filtered-list` and run `publikit verify filtered-list`.
Run `publikit skill install` once to make the bundled instructions discoverable.
After a CLI upgrade use `publikit skill update`. In CI run `publikit skill check --json`.
The CLI works offline. Recipe and stylesheet output requires `--write`.

Every staged package has a versioned `publikit.manifest.json`, a
`docs/llms.txt` index, Markdown for its documented exports and the related
examples under `docs/examples/`. The manifest records the verified public source commit
when available. Local packs include uncommitted changes. Use the
archive hashes for exact build identity. [Catalog sources](./scripts/catalog/)
are shared with the website. Keep authored guidance in a
`<source-name>.publikit.json` file beside the implementation, keyed by
public export. See [ExpandableDrawer](./packages/ui/src/components/expandable-drawer/expandable-drawer.publikit.json).

Run `node scripts/test-catalog.mjs` from the Publikit directory with Chromium installed.
The integration test builds fresh archives, installs tools and packages in
two temporary npm projects. The first includes only the eight packages in wave A.
The second covers all packages. The checks exercise public imports, extracted
files and recipe behavior in the browser. Package installation needs the
registry. The installed CLI itself works offline.

## Agent access

Open [Agent](http://localhost:6622/examples/agent/) on the local website. The [UI agent contract](./packages/ui/docs/AGENT.md) describes the separate entry, registration, cancellation and the eight custom primitives.

## Development checks

Follow the [development guide](./docs/development.md) to add a component and check the installed examples.

Use Bun 1.5.0 and Node 26. The packages support Node 24 or newer. Repeat the catalog and contract checks on Node 24. Install once at the workspace root with `bun install --frozen-lockfile`.
From this directory, run `bun run lint`, `bun run typecheck`, `bun run test` and `bun run test:contracts`.
Use `bun run dev` for the site and `bun run build` for a production build.
[Catalog sources](./catalog/) supply the site and the CLI. The [coding tasks](./evals/coding-agents/tasks.json)
are separate from the [offline generative UI comparison](./evals/generative-ui/), which runs with `bun run eval:generative`.

## Release baseline

Run these checks from the Publikit directory with the pinned Bun, Node 26 on
the same architecture, Git, tar, installed workspace dependencies and a
Playwright Chromium browser. Set `PUBLIKIT_BROWSER=msedge` to use Edge.

```sh
node --test scripts/baseline/baseline.test.mjs
node scripts/baseline/index.mjs
```

The baseline builds all local archives, checks public npm metadata and installs
the same archives in temporary npm and isolated Bun consumers. It checks UI
without Recharts and renders a JSON report without extra decoders. The list, board and read-only report demos exercise the agent.
The visual checks run against both consumers and the website. A host can also supply its own CSS and import inventory. CSS and JS minification
are tested together, on and off. It requires network access and publishes
nothing. The results are in `test-results/publikit-baseline/report.json`.
A report without `tests` is incomplete.

All five [regression checks](./scripts/baseline/checks.mjs) must pass in every run.
The installed npm consumer also exercises the agent policy and controlled moves.
Ordinary bundles are checked for accidental imports of the bridge.

## Tailwind v4

Import Tailwind once. Each visual library exposes `styles.css` and registers
its own class sources. The UI entry includes base resets, semantic token
mappings, utilities and animations. `palette.css` is optional. Hosts can
supply their own variables. See [UI](./packages/ui/README.md#styles-tailwind-v4).

Use the [installed CLI](./packages/cli/README.md) to list imports for the packages
you use. Add `--write` to create `publikit.css` in your project. Import the
file once after Tailwind. Declare each listed package directly when using an
isolated package manager.

```sh
publikit styles filtersbar views
publikit styles filtersbar views --write
```

For example, FiltersBar needs these entries in order.

```css
@layer ui-sdk, theme, base, publikit, components, utilities;
@import "tailwindcss";
@import "@publikit/ui/styles.css";
@import "@publikit/rulebuilder/styles.css";
@import "@publikit/filtersbar/styles.css";
@import "@publikit/ui/palette.css";
@custom-variant dark (&:where(.dark, .dark *));
```

## Release preparation

From the Publikit directory run `node scripts/pack.mjs`. Each run creates a new
directory in `test-results/publikit-pack`. Use the `artifacts.json` file
written on success to identify the archives and verify their SHA-512 hashes.
Source manifests are private. The build starts at each exported
TypeScript entry, preserves ESM module boundaries and produces declarations,
relative CSS sources, JSON catalogs, README and license notices. Dependencies
between Publikit packages, including peers, use the exact candidate version
from the 21 package manifests. [Changesets](./.changeset/config.json) keeps
them in a single fixed group. Staging leaves workspace imports
unchanged. Review the tarball manifest and contents before approving a release.

All 21 libraries carry the [MIT license](https://spdx.org/licenses/MIT.html).
Each package ships its own Pirimera copyright and license. See the
[contributor credits](./CONTRIBUTORS.md) for earlier work. UI and Liquid Glass
also retain their third-party notices. The website is excluded from npm publication.

Run `node scripts/licenses.mjs` to check the source grants and the locked
dependency graph, including peers, optional packages and developer tools.
The [license policy](./docs/licenses.md) explains the reports, third-party
notices and review process. The packer verifies the actual notices in each
archive. The website collects credits from the client build and its assets.

Source manifests stay private. Each package links to its directory in
[Pirimera/publikit](https://github.com/Pirimera/publikit) and uses the shared
issue tracker. The packer records the checkout commit in every catalog.
For local changes, check `source.dirty` and the archive hashes in the report.
Stable archives target `latest` and prereleases target `beta`. Check `holdReasons` in the
artifact index and obtain explicit approval for each release wave.

### Rehearse a release

Run `node scripts/candidate.mjs` with Node and Bun from the repository pins,
npm, pnpm and a Playwright browser installed. See [development](docs/development.md)
for the pnpm setup. Set `PUBLIKIT_BROWSER=msedge` to use Edge on
Windows. The candidate job requires a clean
checkout of the source repository. Local runs with uncommitted files mark
`source.dirty` in the report. Use `--clean` to enforce the same check locally.

Each run writes to a new `test-results/publikit-candidate/candidate-*` directory.
Keep the tarballs, `artifacts.json` and `report.json` together. Check that
`checks` is `passed` and inspect the commit, tool versions, package manifests,
license notices, file inventories, SHA-512 digests and all six consumer results.
The review covers the locked workspace. Recheck license changes if a consumer
installs different versions or bundles additional integrations.

The registry binds to the loopback interface and serves only the staged scope
in dependency order. External dependencies still use the public npm registry.
Fresh projects use npm's linked installation strategy and isolated installs for pnpm and Bun.
Each manager runs with and without Recharts. The checks cover Node,
TypeScript, Vite development and production, browser exports and Tailwind sizes.
Each archive gets an npm dry run against a read-only loopback registry. Public
metadata comes from separate unauthenticated reads. No CI step publishes.

To test individual installs, cumulative release waves and examples, replace
`<directory>` with the same candidate directory. Keep `installations.json` with
the archives for [release review](./docs/release.md). Build the site before
comparing the installed Field Journal with its website preview.

```sh
bun run test:installations --artifacts <directory>
node scripts/test-catalog.mjs --artifacts <directory>
bun run build
node scripts/test-journal.mjs --artifacts <directory>
```

Review `registry.versions`, `maintainers`, `before`, `planned` and `rollback`
per package. A 404 leaves ownership and tags unknown (`null`). The check
rejects a candidate found in the version history, including removed versions.
Held packages and packages with unknown tags have no proposed tag change.
Verify scope access and refresh metadata before any separately approved
release. Preserve unrelated tags. On rollback, restore the prior target when
known. For a first release, plan a withdrawal notice and a corrected version.

## Compared with UI SDK and shadcn

| Publikit | UI SDK | shadcn |
|----------|--------|--------|
| behavior | behavior | headless library ("base": `ui-sdk`, `radix`, `base`, `aria`) |
| primitive | primitive | — (inside the headless library) |
| slot | slot | `data-slot` |
| part | part (`createParts`, custom part) | `ui` item (`components/ui/*`) |
| component | wrapped parts | `component` item |
| package | — | — (the registry ships files, not packages) |
| `block` (editor content) | — | `block` item (a page section) |
