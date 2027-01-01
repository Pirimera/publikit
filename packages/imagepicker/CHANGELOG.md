# Changelog

All notable changes to `@publikit/imagepicker` will be documented in this file.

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

- Cancel stale work on dismissal, Back, disable and unmount. Keep the dialog open on failure and serialize preset, crop and removal requests.
- Release crop sources and rejected previews. Preserve transparency for PNG, WebP and GIF input. Crop non-square presets to match the tile preview.
- Respect disabled roots, inherit nested labels and use distinct accessible names for unlabelled presets.
- Supply an AbortSignal to upload handlers. Existing handlers accepting just the blob still work. Callers invoking an UploadFn directly should pass a signal.
- Use `useImagePickerData()` in the owning form for onboarding preview cleanup. The picker no longer revokes URLs received through props.

### Added

- Composite parts: `ImagePickerTrigger`, `ImagePickerContent`, `ImagePickerPresets`,
  `ImagePickerUpload`, `ImagePickerCrop`. Default children of `ImagePicker` are the
  trigger and the dialog; omit the trigger and pass `open` / `onOpenChange` for a
  host-owned open button (`ImagePickerDialog` is that composition).
- `ImagePickerLabelsProvider` / `useImagePickerLabels`. New labels: `dropHint`, `presets`.

### Changed

- **Breaking:** `ImagePickerButton`, `CropView`, `PresetView`, `UploadView`, `PickerDialog`
  and `useImagePicker` are gone — use the parts above. `classNames` keeps only crop and
  preset-grid slots; dialog / trigger / upload chrome use each part's `className`.
- Upload uses `@publikit/ui` `FilePicker` (dropzone + type/size checks) instead of a
  hidden file `Input`. Presets are a `Listbox` (one tab stop). Dialog chrome uses
  `DialogHeader` / `DialogFooter`. Closing the dialog is the root's job (no double-close).

## 0.1.0-beta.0 - 2026-06-21

### Changed

- Coordinated beta release: version aligned to `0.1.0-beta.0` across all
  `@publikit/*` packages (pre-1.0.0).
- Styled defaults on `@publikit/ui` (`Dialog`, `Tabs`, `Button`, `Input`,
  `Badge`) with token-driven `DEFAULT_IMAGE_PICKER_CLASS_NAMES`.
- Dependencies target `@publikit/ui@^0.1.0-beta.0` and
  `@publikit/utils@^0.1.0-beta.0`.
- Published to npm with dist-tag **`beta`**.

## [1.0.1] - 2026-06-16

### Changed

- Dependency range now targets `@publikit/utils@^1.0.1`.

## [1.0.0] - 2026-06-16

Initial release of the headless/slot `@publikit/imagepicker` package.

### Added

- Headless `ImagePicker` with crop, presets, upload, and onboarding modes.
- `classNames`, `labels`, `features`, and `slots` props on all public components.
- Composable sub-components: `ImagePickerButton`, `CropView`, `PresetView`, `UploadView`.
- `useImagePicker` hook for custom dialog layouts.
- Radix Dialog and Tabs for accessible behaviour.
- Helper exports: `getCroppedImg`, `centerAspectCrop`, `centerFreeCrop`,
  `resolveImagePickerLabels`, `DEFAULT_IMAGE_PICKER_LABELS`, `IMAGE_PICKER_CONSTANTS`,
  `ERROR_MESSAGES`.
- Stable `data-slot` attributes for CSS, tests, and non-Tailwind consumers.
- Shared class merging via `@publikit/utils`.
- Vitest test suite.

Consumers import `react-image-crop/dist/ReactCrop.css` once in the app and provide
all styling via `classNames`.
