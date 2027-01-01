# Changelog

## 2.2.0

### Patch Changes

- Updated dependencies [f72d254]
  - @publikit/ui@2.2.0
  - @publikit/views@2.2.0

## 2.1.0

### Patch Changes

- Updated dependencies [baa3c83]
  - @publikit/ui@2.1.0
  - @publikit/views@2.1.0

## 2.0.0

### Patch Changes

- 680e107: Review the 2.x migration guide in `docs/migration.md` inside the installed package. The README lists exact install commands, peer versions and any required Tailwind imports.
- 5639269: Link each package to its source directory, README and shared issue tracker in Pirimera/publikit. Catalogs record the checkout commit.
- Updated dependencies [680e107, 5639269]
  - @publikit/ui@2.0.0
  - @publikit/views@2.0.0

## 2.0 migration notes

These notes describe changes in the source tree before the first coordinated 2.x release. See the [migration guide](../../docs/migration.md) for upgrade steps.

- Ship JSON reports only. Move the experimental OpenUI decoder and its tests to the offline evaluation suite.

- Validate distinct source selections in the exported schema and bind each stream to its initial catalog.
- Hide reports with missing scope fields or unavailable permission checks. Reject ambiguous catalogs and invalid display data before rendering any section.
- Handle transport startup and cleanup errors and include final validation in the timeout.
- Wrap long values and use the shared table row header in breakdowns. Correct the catalog import for `sourcesFor`.
