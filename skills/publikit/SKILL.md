---
name: publikit
description: Build, troubleshoot or review React interfaces in a project that consumes @publikit packages. Use for component selection, views and drawers, generated reports, Tailwind styles, and installed API or version mismatches.
---

# Use Publikit in a project

Read the project's instructions, package manifest and mounted stylesheet. Find a nearby implementation with the same user interaction. Reuse host components, translation wiring, permission checks and data ownership where they already solve the task.

## Discover the installed API

Keep all directly installed Publikit packages on the same exact version. Check that version is available before changing dependencies. For a stable install, use a released version without a prerelease suffix.

Use the package manager specified by the project and its lockfile. Keep that manager for dependency changes and checks. Work in the package that directly declares `@publikit/cli`, even if a workspace hoists the binary. For the `publikit` commands below, use the local launcher for that project, such as `npm exec --offline --no -- publikit`, `pnpm exec publikit` or `bun run publikit`. Do not download a substitute CLI or change lockfile formats.

- Run the project's local `publikit info --json` and `publikit doctor --json`. Resolve relevant version, peer, duplicate SDK and CSS issues before choosing an API. Use `publikit skill check --json` to diagnose a project skill that has drifted from the local CLI. Preserve local edits.
- Search by intent with `publikit search "<task>" --json`. Inspect the relevant export with `publikit inspect "<package>#<export>" --json`. Check props, variants, slots, styles and example IDs.
- If the CLI is unavailable, read the installed package's `publikit.manifest.json`, `docs/llms.txt`, public declarations and examples. Confirm that a capability exists in the installed version before using it.
- If a public API is missing, describe the interaction, package version, public options tried and the smallest API addition needed. Avoid invented props, private imports, SDK internals and copied implementations. Continue independent parts of the task.

## Compose and verify

1. Choose a recipe or example that matches the task. Read `publikit recipe <id> --json` and account for every file and dependency. For a simple change, an existing host example and the inspected component may suffice.
2. Keep domain content and routing in the project. Preserve accessible names, keyboard focus, locale and direction. Register agent actions only with explicit host authorization. Validate generated layouts against current data and scope before rendering.
3. Preview `publikit styles`. Check import order in the mounted Tailwind v4 entry, include each required stylesheet once and preserve project tokens. For new recipe or CSS files use `--write` only when requested, with a fresh single name for `--out`.
4. For trusted installed code, run `publikit verify <recipe-id> --json` for the chosen recipe or `publikit verify --all --json` for a full recipe audit. Run the host's type check, production build and relevant behavior tests. Report checks you could not run.
