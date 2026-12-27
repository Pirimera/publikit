# Changelog

## [Unreleased]

- Verify the switch-layout recipe and compare the tested recipe IDs with the installed catalog.
- Check command arguments before writes, require local portable output names and clean up incomplete copies.
- Report invalid catalogs, ambiguous example IDs, SDK duplicates and mismatched project version ranges. A broken package no longer prevents stylesheet generation for independent packages.
- Recognize URL imports and same-file Tailwind order in doctor, even with missing peers. Support lowercase lookups of component names.
