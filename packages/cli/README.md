# @publikit/cli

Use the local `publikit` binary with Node 24 or newer. The CLI works offline with installed release archives and with a source workspace. The reusable [Publikit skill](../../skills/publikit/SKILL.md) travels in this package.

## External packages

| Package | Installed by | License | Used for |
|---|---|---|---|
| `semver` | This package | ISC | Checks installed versions against peer ranges in `doctor` |

## JSON compatibility

Read `schemaVersion` and `ok` before using command results. Schema 1 clients should accept additional fields. Handle errors through `error.code` or the issues returned by `doctor`. Install the CLI and the libraries at one exact version. See [compatibility checks](https://github.com/Pirimera/publikit/blob/main/docs/maintenance.md).

## Run the local CLI

Use your project's existing package manager and lockfile. In the examples below, replace the initial `publikit` with the local invocation for your project.

| Package manager | Check the installation |
| --- | --- |
| npm | `npm exec --offline --no -- publikit doctor --json` |
| pnpm | `pnpm exec publikit doctor --json` |
| Bun | `bun run publikit doctor --json` |

## Install the project skill

Run the locally installed CLI from the package that declares `@publikit/cli` as a dependency or dev dependency. A workspace can hoist the binary. A declaration at the root covers the root only. An archive supplies its bundled skill and a source workspace uses the same skill directly from the checkout. Installing npm packages never writes agent instructions.

```sh
publikit skill install
publikit skill check --json
publikit skill update
```

`install` creates `.agents/skills/publikit/SKILL.md` with a version and checksum comment. Commit that file if your project shares agent instructions. Use `check` after the locked dependency install in CI. It writes nothing and exits with a nonzero status for missing, stale or locally edited instructions. After upgrading the CLI, run `update` and review the diff. Current copies are left alone. If the file has local edits or no management comment, review and move it before installing again. Keep project-specific guidance in your project's own instructions. Linked destination paths are rejected.

## Discover and copy

```sh
publikit info --json
publikit search "filtered list" --json
publikit inspect "@publikit/ui#ExpandableDrawer" --json
publikit recipe list-detail --json
publikit recipe list-detail --write --out record-panel
publikit styles filtersbar views --write
publikit doctor filtersbar views --json
publikit verify list-detail --json
```

`info` shows installed versions and CSS exports. Search matches component names, descriptions and recipes. Inspect an exact public entry and export name. The result includes defaults, props, variants, related exports, slots, explicit agent actions and example IDs. A missing action means the catalog promises no such capability. Runtime actions require registration and permission from the host.

`recipe` accepts either a recipe ID or an example ID from `inspect`. The response includes dependencies, style entries, theme requirements, `Example.tsx` and all supporting files. Import its default export in your own React tree. Check the listed dependencies even if another package happens to install them transitively.

Use `styles --write` and `recipe --write` to create CSS and examples. Output is a fresh CSS file or recipe directory in the current project. Choose a single portable name with `--out`. Paths, trailing periods and reserved Windows device names are rejected on every platform. A collision leaves the existing file or directory untouched. Use one ID per `recipe` or `inspect` call. Ambiguous example IDs and conflicting file names stop the copy.

## Integrate styles

Pass package names to restrict the stylesheet to their dependency closure. Without names the CLI includes every installed Publikit stylesheet. Import the generated file from the Tailwind v4 entry. Adjust its relative path for your project.

```css
@layer ui-sdk, theme, base, publikit, components, utilities;
@import "tailwindcss";
@import "./publikit.css";
@import "@publikit/ui/palette.css";
@custom-variant dark (&:where(.dark, .dark *));
```

The palette is optional if the host supplies its own tokens. `doctor` checks peer versions, the Publikit release, SDK resolution, catalogs and CSS import declarations in root CSS files and under `src/`. It counts quoted and URL imports across these files, skips comments and strings, and checks that Tailwind comes first when the declarations share a file. Missing peers do not suppress CSS diagnostics. Direct project version checks apply to semver ranges. File and workspace references still use the installed release checks. With several independent CSS entries, inspect duplicate reports per entry. It cannot establish that a stylesheet is mounted in a running app.

## Verify an example

`verify <recipe-id>` checks a packaged recipe, and `verify --all` checks every installed recipe. With no argument it selects the first available recipe. Choose one ID or `--all`. For example, `publikit verify switch-layout --json` checks that a selection survives changes between layouts. Use only trusted installed code. Verification uses TypeScript, Vite 8, Tailwind CSS 4, `@tailwindcss/vite`, `@playwright/test`, React types and a preinstalled Chromium browser in the consuming project. Use `PUBLIKIT_BROWSER=msedge` with an installed Edge browser. Install the dependencies listed by the selected recipes. The CLI installs nothing.

Type checking resolves imports from the project. Vite builds JS and CSS in memory without loading a project Vite config. Playwright exercises the selected examples with intercepted browser requests. Run the host's own tests separately after editing copied files.

Every command supports `--json`. Schema version 1 includes `ok` and the result, an `error` with `code`, `file` and `message`, or a list of diagnostic `issues`. Failures set a nonzero exit status. Read `docs/llms.txt` and `publikit.manifest.json` inside an installed package for direct access.
