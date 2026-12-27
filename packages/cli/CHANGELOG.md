# Changelog

## 2.0 migration notes

These notes describe changes in the source tree before the first coordinated 2.x release. See the [migration guide](../../docs/migration.md) for upgrade steps.

- Verify the switch-layout recipe and compare the tested recipe IDs with the installed catalog.
- Check command arguments before writes, require local portable output names and clean up incomplete copies.
- Report invalid catalogs, ambiguous example IDs, SDK duplicates and mismatched project version ranges. A broken package no longer prevents stylesheet generation for independent packages.
- Recognize URL imports and same-file Tailwind order in doctor, even with missing peers. Support lowercase lookups of component names.
