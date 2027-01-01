# Changelog

## 2.2.0

No changes in this release.

## 2.1.0

No changes in this release.

## 2.0.0

### Minor Changes

- eb4eb80: Install the bundled Publikit skill with `publikit skill install`. Use `skill check` in CI and `skill update` after upgrading the local CLI. Edited project skills are preserved.
- 2bb48be: Use Publikit from a Bun source workspace with the same catalog generator and project skill as packaged installations. Run skill commands from the package that directly declares the CLI.

### Patch Changes

- 680e107: Review the 2.x migration guide in `docs/migration.md` inside the installed package. The README lists exact install commands, peer versions and any required Tailwind imports.
- 5639269: Use the consuming project's npm, pnpm or Bun launcher for the installed CLI. The project skill and package guides now show local commands for each manager.
- 5639269: Link each package to its source directory, README and shared issue tracker in Pirimera/publikit. Catalogs record the checkout commit.

## 2.0 migration notes

These notes describe changes in the source tree before the first coordinated 2.x release. See the [migration guide](../../docs/migration.md) for upgrade steps.

- Verify the switch-layout recipe and compare the tested recipe IDs with the installed catalog.
- Check command arguments before writes, require local portable output names and clean up incomplete copies.
- Report invalid catalogs, ambiguous example IDs, SDK duplicates and mismatched project version ranges. A broken package no longer prevents stylesheet generation for independent packages.
- Recognize URL imports and same-file Tailwind order in doctor, even with missing peers. Support lowercase lookups of component names.
