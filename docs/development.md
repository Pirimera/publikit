# Developing Publikit

Use Node 26 and the Bun version pinned in [package.json](../package.json) on the
same architecture. Node 24 is the minimum supported runtime. Git and tar are
required for the contract and packaging checks.

Run these commands from the repository root.

```sh
bun install --frozen-lockfile
bun pm untrusted
bun run versions:check
bun run boundaries
bun run licenses
bun run lint
bun run typecheck
bun run test:contracts
bun run test:workspace
bun run test
bun run build
```

Bun installs packages in isolation. The workspace includes the libraries and
CLI, the site and the catalog. Field Journal is a separate consumer.
The workspace uses the native TypeScript CLI for checks and the TypeScript 6
API for code generation. The root tsconfig also checks the catalog scripts and
shared DOM setup.

Leave OpenUI's installation telemetry script blocked. Inspect changed install
scripts before granting trust. For direct invocations outside the workspace
scripts set `OPENUI_TELEMETRY_DISABLED=1` and `ASTRO_TELEMETRY_DISABLED=1`.
Use `bun run dev` for the local site. For browser checks, install Playwright
Chromium or set `PUBLIKIT_BROWSER=msedge` to use installed Edge.

## Use a source workspace

Pin the whole checkout at a reviewed commit, for example under `vendor/publikit`.
Add `vendor/publikit/packages/*` to the host's Bun workspaces. Declare the
libraries and `@publikit/cli` with `workspace:*` in the consuming package.
Install its peers and provide the TypeScript 6 compiler API at the workspace
root. Run the local CLI from the package declaring it, even when Bun hoists
the executable. Run `publikit doctor --json` after adding the stylesheet imports.

Catalog commands rebuild in memory from the checkout on each invocation.
They share the site's catalog and recipe generator. Only packages resolving
to this checkout use those results. The CLI reads `skills/publikit/SKILL.md`
directly and `publikit skill check --json` detects changes to the installed copy.
Release archives carry their own manifests, example files and skill.

`bun run test:workspace` creates an isolated consumer, repeats installation
with the frozen lockfile and exercises changes to guidance, a demo and the
skill in a temporary checkout. `bun run candidate` checks archive consumers
separately under npm, pnpm and Bun. Only the archive matrix needs all three
executables on PATH. Use the [release check](../.github/workflows/release-check.yml)
version of pnpm (12.29.0). Check `pnpm --version` outside this Bun workspace.
The candidate records each tool version, uses a fresh store per pnpm installation
and tests the local CLI launcher with the project's package manager.

## Work on a component

1. Edit the implementation, public exports and adjacent guidance in `packages/<name>/src/`.
2. Add a story to [catalog/demos](../catalog/demos/). Keep shared examples and helpers
   in [catalog/kit](../catalog/kit/). A demo can import public package entries and
   local helpers. Site navigation and virtual modules belong to [apps/web](../apps/web/).
3. Start `bun run dev`. Check the component in both themes and reading directions.
   Follow the [demo guide](../apps/web/README.md#writing-a-demo) for naming and coverage.
4. Run the library tests, then check the catalog and the site.

```sh
bun run --cwd packages/ui test
bun run typecheck
bun run test
bun run test:contracts
bun run build
```

Use `bun run test` to run one package at a time. Bun runs up to four isolated
files in parallel inside each package. This keeps timing-sensitive tests from
competing with dozens of DOM workers. Each script selects its own environment. DOM tests use [shared cleanup](../tests/dom.ts), jsdom
and package-specific stubs. CLI and archive checks use Node.

## Review the product site

Follow the [website guide](./website.md) for the page map and browser checks.
Run `bun run build` and `bun run test:site` in `apps/web`.

## Check the distribution

See [Release review](./release.md) for Changesets and the approval checks.

- Run `bun run pack:local`. Keep the printed directory and use it for
  `bun run test:installations --artifacts <directory>`,
  `node scripts/test-catalog.mjs --artifacts <directory>` and
  `node scripts/test-journal.mjs --artifacts <directory>`. These checks need a
  browser and registry access for third-party dependencies.
- Review [project skill scenarios](../evals/coding-agents/skill.md) when changing agent instructions.
- Edit the [agent skill](../skills/publikit/SKILL.md) at its source. Packaging
  copies the skill into the CLI archive. Check the [coding tasks](../evals/coding-agents/tasks.json)
  against the resulting catalog.
- Run `bun run eval:generative` to replay [synthetic report streams](../evals/generative-ui/).
  This checks decoder behavior and bundle size. It makes no live model calls.
- The [Field Journal](../examples/field-journal/) runs separately against installed
  packages. Keep its dependency versions exact and outside workspace resolution.
