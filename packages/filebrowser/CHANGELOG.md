# Changelog

All notable changes to `@publikit/filebrowser` are documented here.

## 2.2.0

### Patch Changes

- Updated dependencies [f72d254]
  - @publikit/ui@2.2.0
  - @publikit/utils@2.2.0

## 2.1.0

### Patch Changes

- Updated dependencies [baa3c83]
  - @publikit/ui@2.1.0
  - @publikit/utils@2.1.0

## 2.0.0

### Patch Changes

- 680e107: Review the 2.x migration guide in `docs/migration.md` inside the installed package. The README lists exact install commands, peer versions and any required Tailwind imports.
- 5639269: Link each package to its source directory, README and shared issue tracker in Pirimera/publikit. Catalogs record the checkout commit.
- Updated dependencies [680e107, 5639269]
  - @publikit/ui@2.0.0
  - @publikit/utils@2.0.0

## 2.0 migration notes

These notes describe changes in the source tree before the first coordinated 2.x release. See the [migration guide](../../docs/migration.md) for upgrade steps.

### Fixed

- Validate folder selections against the current path and listed folders. Ignore repeated Enter presses, keep focus through folder loads and increase breadcrumb targets.

### Added

- Composite parts: `FileBrowser` (root) with `FileBrowserBreadcrumb`, `FileBrowserList` and `FileBrowserConfirm`, laid out freely inside it, so a host can put the confirm button in its dialog footer.
- `busy` on the root: while the host works on the confirmed item the list stays visible but read-only (`aria-busy`) and the confirm button shows `labels.busy`.
- Long paths collapse behind an ellipsis button (`FileBrowserBreadcrumb maxItems`, default 4).
- Labels `list`, `showFullPath` and `busy`.

### Changed

- **Breaking:** `FileBrowserPanel` is replaced by the parts above. Cancel is no longer part of the package — hosts render their own (the `cancel` label and `onCancel` are gone); set `confirmDisabled` on `FileBrowser` to guard button and keyboard or pointer shortcuts together. Remove `disabled` from `FileBrowserConfirm`.
- **Breaking:** `FileBrowserBreadcrumb` (the crumb type) is renamed `FileBrowserCrumb` and loses the unused `kind`.
- The item list is a `@publikit/ui` `Listbox` (UI SDK) with manual activation: one tab stop, arrow keys, Home / End and typeahead, `aria-selected` options instead of a column of toggle buttons. Enter opens a folder or confirms the selected file.
- The breadcrumb is built on `@publikit/ui` `Breadcrumb`.
- Dates are formatted with one `Intl.DateTimeFormat` per locale instead of one per row.

### Removed

- **Breaking:** `FileBrowserPort`. The host now loads folders and passes the results as data.

## 0.1.0-beta.0

Initial release: `FileBrowserPanel`, `FileBrowserPort` and the data and label types.
