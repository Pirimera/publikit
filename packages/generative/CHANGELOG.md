# Changelog

## 2.0 migration notes

These notes describe changes in the source tree before the first coordinated 2.x release. See the [migration guide](../../docs/migration.md) for upgrade steps.

- Ship JSON reports only. Move the experimental OpenUI decoder and its tests to the offline evaluation suite.

- Validate distinct source selections in the exported schema and bind each stream to its initial catalog.
- Hide reports with missing scope fields or unavailable permission checks. Reject ambiguous catalogs and invalid display data before rendering any section.
- Handle transport startup and cleanup errors and include final validation in the timeout.
- Wrap long values and use the shared table row header in breakdowns. Correct the catalog import for `sourcesFor`.
