# @publikit/imagepicker

Styled image picker for React — crop, presets, upload, and onboarding modes — built from parts on `@publikit/ui`.

## Features

- **Composite parts** — `ImagePicker` root with `ImagePickerTrigger`, `ImagePickerContent`, `ImagePickerPresets`, `ImagePickerUpload` and `ImagePickerCrop`
- **Image upload** — `@publikit/ui` `FilePicker` dropzone with type/size checks (JPEG, PNG, GIF, WebP; 5 MB)
- **Crop** — `@publikit/ui` `ImageCropper` with aspect ratio or free-form cropping
- **Presets** — listbox of tiles (one tab stop); a picked preset is rasterised to PNG and stored like an upload
- **Shapes** — `config.shape`: `circle` or `rounded`
- **Two modes** — `edit` (upload via `onUpload`) and `onboarding` (returns blob URL + blob)

## Installation

Install `@publikit/imagepicker` from npm. Pin all direct Publikit dependencies to the same version.
With `@publikit/cli` installed, run `publikit styles imagepicker` to list the CSS imports.

Crop selection and handles take their names from `@publikit/ui` labels (`cropArea`, `cropHandle`).

## External packages

| Package | Installed by | License | Used for |
|---|---|---|---|
| `lucide-react` | The app | ISC | Icons |
| `react` | The app | MIT | Runtime of the components |
| `react-dom` | The app | MIT | Peer of `@publikit/ui`, which this package draws with |

## Quick Start

```tsx
import {
  ImagePicker,
  ImagePickerContent,
  ImagePickerTrigger,
  CIRCULAR_CROP,
} from '@publikit/imagepicker';

// Default composition (trigger + dialog)
<ImagePicker
  config={CIRCULAR_CROP}
  initials="AB"
  labels={{ changeTitle: 'Change Avatar', cropTitle: 'Crop Your Photo' }}
  value={avatarUrl}
  onChange={setAvatarUrl}
  onUpload={uploadToStorage}
/>;

// Explicit parts
<ImagePicker config={CIRCULAR_CROP} value={avatarUrl} onChange={setAvatarUrl} onUpload={uploadToStorage}>
  <ImagePickerTrigger initials="AB" />
  <ImagePickerContent />
</ImagePicker>;

// Host-owned open button (no trigger)
<ImagePicker open={open} onOpenChange={setOpen} config={CIRCULAR_CROP} value={url} onChange={setUrl} onUpload={upload}>
  <ImagePickerContent title="Add image" />
</ImagePicker>;
```

Or use `ImagePickerDialog` for the same trigger-less dialog.

## API

### `ImagePicker` (root)

| Prop | Notes |
|------|-------|
| `value` / `onChange` | Edit: URL string. Onboarding: `ImagePickerData` |
| `onUpload` | Required in edit mode |
| `config` | `shape` + optional `aspectRatio` |
| `presets` / `features` | Toggle presets tab and remove |
| `labels` | Partial copy; wins over `ImagePickerLabelsProvider` |
| `classNames` | Crop + preset grid slots only |
| `open` / `onOpenChange` | Controlled dialog |
| `children` | Parts; default = Trigger + Content |

### Parts

| Part | Role |
|------|------|
| `ImagePickerTrigger` | Picture / initials button that opens the dialog |
| `ImagePickerContent` | Dialog (tabs or upload, remove, then crop) |
| `ImagePickerPresets` | Preset listbox |
| `ImagePickerUpload` | File dropzone + choose button |
| `ImagePickerCrop` | Crop area + Back / Apply |
| `ImagePickerDialog` | Root + Content for controlled flows |

## Uploads and previews

The picker calls `onUpload(blob, signal)` in edit mode. Pass the signal to the transport.
Closing, disabling or unmounting the picker cancels pending work. Back also cancels
an in-flight crop upload. The picker ignores late results even if the transport
cannot abort a request already sent. Rejection or a null URL leaves the dialog
open for another attempt. Pass `onError` for additional reporting or inline parts.

JPEG input produces JPEG. PNG, GIF and WebP produce a still PNG to preserve
transparency. A circular selection previews the display mask. The stored image
keeps its rectangular bounds. Presets use a centered square crop at 256 pixels.

Use `useImagePickerData()` in the form that owns an onboarding value. It returns
`[value, setValue]` and releases custom blob URLs on replacement, removal and
form unmount. A multi-step form can keep its preview while the picker is hidden.
If you manage this state yourself, release the returned object URL once the form
no longer needs it. The picker only frees its own crop source and rejected previews.

## Labels

`ImagePickerLabelsProvider` sets translated defaults for every picker below it. A picker's own `labels` still wins. Shared strings (`presetsTab`, `dropHint`, …) usually come from the host's i18n bridge.

## Exports

Components: `ImagePicker`, `ImagePickerTrigger`, `ImagePickerContent`, `ImagePickerDialog`, `ImagePickerPresets`, `ImagePickerUpload`, `ImagePickerCrop`.

Labels: `ImagePickerLabelsProvider`, `useImagePickerLabels`, `DEFAULT_IMAGE_PICKER_LABELS`, `resolveImagePickerLabels`.

Helpers: `CIRCULAR_CROP`, `SQUARE_CROP`, `FREE_CROP`, `presetsFromGlob`, `presetToBlob`, `largestCenteredCrop`, `IMAGE_PICKER_CONSTANTS`, `usePresetAwareChange`, `useImagePickerData`.
