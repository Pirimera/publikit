# Publikit architecture

Publikit is a set of React libraries and development tools maintained by Pirimera.
The source tree below is the development layout. Package names and public imports
stay stable. See the [development guide](./docs/development.md) for commands and
[contribution guide](./CONTRIBUTING.md) for the review process.

## Source layout

```text
publikit/
├── apps/web/                  Product site, API reference and interactive previews
├── packages/                  Libraries and CLI, one directory per npm name
├── catalog/                   Private workspace for demos, recipes and their helpers
├── docs/                      Authored guides and migration notes
├── examples/                  Complete applications for consumers
├── skills/publikit/           Instructions for agents using installed packages
├── evals/                     Coding tasks and generative UI evaluations
├── scripts/                   Build, catalog, consumer, browser and release checks
├── tests/                     Shared Bun test setup
├── brand/                     Brand assets and usage guidelines
├── .github/                   Issue forms and pull request template
├── ARCHITECTURE.md
├── README.md
├── package.json
└── tsconfig.base.json
```

Development uses a single isolated Bun installation and one lockfile at the
workspace root. Publikit, `apps/web` and `catalog` are private workspaces. Only
`packages/*` can produce npm archives. Each package declares its dependencies.
The packer converts workspace references to exact versions for distribution.
The root owns the workspace definitions, the Bun lockfile and the tooling
configuration. The license inventory reads this lockfile directly.

The site and catalog stay private. Complete examples run outside workspace
resolution for installation tests. A source preview may load the same example
files during development. Verify a separate copy against the exact archives,
with no source aliases or parent dependency tree.

The [product site](./docs/website.md) lives in `apps/web`. Astro generates
static pages from `site/` and the same serialized catalogs used by the
archive builder. React hydrates interactive controls. Examples render
on the page itself; the separate frame document serves only screen-width
previews, the second side of a comparison and **Open in a new tab**.
Tailwind v4 uses separate style entries for the site and the frame.

## Dependency rules

| Owner | Contract |
|---|---|
| `utils` → `hooks` → `ui` | Each layer builds on the preceding layer. Utilities stay framework independent. UI SDK supplies interaction, focus and keyboard behaviour. |
| Visual packages | Compose public entries. Keep optional features behind separate exports. Pass data, labels, locale, direction and action handlers through the public API. |
| `ui/agent` | Expose explicitly registered state and actions for one session. Check permissions and verify the observed result. The application owns authorization and disposal. |
| `generative` | Validate layouts against an allowed catalog. Render host-provided values, preserve a fallback and hide revoked data. Ship the JSON reader. Keep alternative decoders under `evals/`. |
| `cli` | Read installed metadata offline and verify copied examples. The CLI runs in a development environment. |
| `catalog` | Import only public package entries and local demo helpers. Keep examples independent of site navigation and styles. |
| `apps/web` | Render documentation and interactive previews from the same release data. Load large demos on demand and isolate their viewport in a frame. |

Third-party packages, their licenses and the rules for adding one are in the
[dependency guide](./docs/dependencies.md).

Imports between libraries follow the dependency graph in their manifests.
Reject cycles, deep imports into sibling source trees and runtime imports of
the site, catalog, evaluation harness or build scripts. Keep the agent bridge,
charting and language decoder out of default UI bundles.

## One source for each piece of information

| Authoritative input | Derived output |
|---|---|
| Package exports, TypeScript types and adjacent `*.publikit.json` guidance | Versioned `publikit.manifest.json`, API pages, `docs/llms.txt` and CLI inspection |
| Named stories and recipes in `catalog/` | Live previews, copyable files, CLI recipes and example tests |
| Task guides in `docs/` and technical notes beside the owning package | Localized documentation with stable API identifiers |
| `skills/publikit/SKILL.md` and its references | The skill distributed with the CLI |
| Package manifests, lockfile and [release waves](./scripts/release-waves.mjs) | Dependency order, style imports, staged manifests and release inventory. Wave membership only affects release order. |

A demo has one stable identifier across the website, CLI and tests. Adding a
component means exporting its types, covering its behaviour, recording usage
guidance and supplying a demo. Regenerate the catalog and compile the extracted
example in an isolated consumer. Keep generated catalogs, bundles, archives and
evaluation results out of source control.

Use synthetic records for demos and recorded streams for deterministic tests.
Track live model evaluations separately with the model version, task inputs,
success criteria and cost. They require explicit approval.

## Styling and accessibility

A visual package exposes `styles.css` with sources relative to its installed
files. A consumer imports Tailwind once, adds style entries in dependency order
and chooses the optional Publikit palette or supplies its own tokens. Keep theme
classes, language and direction on the document so popups inherit them.

Build the website with one navigation and search index. Render guides as HTML
and hydrate interactive previews on demand. Preserve stable links, selected
examples and keyboard focus. Exercise English, Turkish and Arabic, both reading
directions, both themes and narrow screens.

## Verification and releases

- Use Bun for unit and component tests. Isolate
  test files, configure jsdom for DOM tests and install explicit test doubles
  in the packages that own them. Keep Node contract tests for the CLI and build
  tools. Playwright checks browser layout, keyboard flows and accessible names.
- Compile public imports and type declarations in clean npm and Bun consumers.
  Verify optional peers present and absent, CSS output, copied examples and
  report rendering. Check that the installed files contain the required licenses
  and notices.
- Changesets versions the libraries together. The packer reads the common version
  from package manifests and pins internal dependencies. Keep the schema version
  separate from the npm version.
- Build each candidate once. Record source commit, archive contents, SHA-512,
  dependencies and registry tags. A separate, explicitly approved workflow may
  publish only reviewed archives in dependency order. Verify their digests and
  tags after publication. Website deployment has its own approval.
