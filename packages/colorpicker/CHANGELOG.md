# Changelog

All notable changes to `@publikit/colorpicker` will be documented in this file.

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

- Follow WCAG sRGB luminance and the exact bold text threshold. Show both contrast boundaries, account for alpha and mirror the overlay in RTL.
- Check the emitted hex before recommending it. Disable the safe-color tool when the target is impossible. Skip contrast guidance for translucent backgrounds.
- Preserve opacity when just the controls are hidden. Keep equivalent CSS colors together and store the committed value on blur.
- Fit three-digit color channels, enlarge compact touch targets, disable contrast settings with the picker and remove temporary clipboard inputs on failure.

### Added

- `ColorPickerLabelsProvider` gives every color picker below it translated
  defaults, so an app translates the picker once instead of per call site.
  `useColorPickerLabels(labels?)` reads them (defaults, provider, then the
  argument).
- Composite parts: `ColorPickerPopover`, `ColorPickerTrigger`,
  `ColorPickerContent`, `ColorPickerField` and `ColorPickerInputGroup` inside
  the `ColorPicker` root. Each part takes its own `id`, `aria-label` /
  `aria-labelledby` and `className`, so a `<label htmlFor>` names the field.
- `ColorPickerContent` placement props (`side`, `align`, `sideOffset`,
  `alignOffset`, `anchor`, `collisionPadding`, `initialFocus`), so a picker in
  a side panel can open beside the panel instead of below its trigger.
- Channel fields carry full names (`labels.red`, `labels.hue`, …) with short
  visual tags (`labels.redShort`, …); harmony modes have full names plus
  `*Short` button text. Composite strings are templates with `{name}`
  placeholders: `presetsGroup`, `harmonyColors`, `preview`, `formatSwitch`,
  `contrastStatus`, `contrastLevelOption`.

### Changed

- The name of a harmony mode holds its visible short tag (`Complementary, Comp`),
  so speech input can press it.
- Peer `lucide-react` 1.
- **Breaking:** `onChange` always emits hex (`#rrggbb`, or `#rrggbbaa` below
  full opacity); `value` accepts any CSS color. `format` / `onFormatChange`
  only pick the hex, RGB or HSL fields. With `alpha={false}` the emitted color
  is opaque, so consumers no longer convert it.
- **Breaking:** `ColorPicker` is a root that takes the parts as `children`
  instead of a `variant`. The old popover is `ColorPickerPopover` +
  `ColorPickerTrigger` + `ColorPickerContent` (+ `ColorPickerField`), the old
  one-row field is `ColorPickerInputGroup` around a `size="sm"` trigger and an
  `appearance="bare"` field, and a panel in the page is `ColorPickerContent`
  without a popover. Panel props (`sections`, `presets`, `contrast*`) moved to
  `ColorPickerContent`; `panelHeader` / `panelFooter` are its `header` /
  `footer`; `open` / `onOpenChange` moved to `ColorPickerPopover`; a custom
  trigger is `ColorPickerTrigger render`.
- The popover is never taller than the room on the side it opened into: the
  body scrolls between a fixed header and footer, so a picker near the top or
  bottom of the viewport is no longer cut off.
- The whole picker is one UI SDK Color Picker root (`@ui-sdk/react/color-picker`)
  built from the `ColorPicker*` parts of `@publikit/ui`: area, sliders, color
  and channel fields, eyedropper and swatch lists are SDK parts, so the package
  keeps no HSVA state or text drafts. The area is one two-axis slider thumb
  (arrows move saturation and brightness, Shift steps by 10), and a grey keeps
  its hue.
- Swatch strips are listboxes (one tab stop, arrow keys between swatches,
  `aria-selected` on the current color); the harmony modes are a toggle group;
  the contrast menu uses radio items.
- Contrast and palette math run on `@ui-sdk/core/color`; tints and shades mix
  in oklab and keep the color's alpha.
- Screen readers hear UI SDK's English value texts on the area and sliders
  (for example "200 degrees") until UI SDK lets authors override
  `aria-valuetext` ([vercel-labs/ui#686](https://github.com/vercel-labs/ui/issues/686));
  the accessible names stay localized through `labels`.

### Removed

- **Breaking:** the public API is `ColorPicker`, the labels provider and hook,
  `DEFAULT_COLOR_PICKER_LABELS`, and the prop types. The parts (`ColorSwatch`,
  `ColorArea`, `ColorSlider`, `ContrastBar`, `ContrastCurveOverlay`,
  `DualPreview`), `useHexDraft` / `useColorDraft`, the color model
  (`parseColor`, `formatHex`, …), contrast, random and palette helpers, the
  section resolvers and `HUE_GRADIENT` are no longer exported. Use
  `@publikit/ui` `ColorPicker*` parts to build another picker.
- **Breaking:** `resolveColorPickerLabels` (use `useColorPickerLabels`) and the
  `value` label (HSV brightness has no field of its own).
- **Breaking:** `variant` and `ColorPickerVariant`, `sections.input` (place a
  `ColorPickerField` instead), and the `root`, `trigger`, `swatch`, `input` and
  `content` keys of `classNames` (style the parts with `className`).
- The `@ui-sdk/react` dependency: the package reaches UI SDK only through
  `@publikit/ui`, plus `@ui-sdk/core/color` for math.

## 0.1.0-beta.0

Initial release. Extracted from `@publikit/ui` (`color-picker.tsx` +
`color-utils.ts`) once the component outgrew a single-file base atom.

### Added

- Random color (`random` prop, default on) and contrast-safe random (shown when
  `contrastAgainst` is set) via `randomHsva` / `randomContrastSafeHsva`.
- Copy control (`copy` prop, default on) that writes the active format string
  to the clipboard with brief “Copied” feedback.
- Harmony swatches (`harmony`, default on) with complementary / analogous /
  triad / split / tetradic modes.
- Tints & shades ladder (`tintsShades`, default on).
- Grouped presets: `presets` accepts `string[]` or `{ label, colors }[]`.
- Favorites: star control when `onFavoriteColorsChange` is provided; persistence
  stays with the consumer (`favoriteColors` / `maxFavorites`).
- Dual preview (`dualPreview`, default on): live text + icon samples using the
  active color; sits on `contrastAgainst` when contrast guidance is enabled.
- Section config (`sections` / `ColorPickerSections`): every panel block
  (area, fields, hue, preview, hex input, contrast, tools, palette strips)
  is toggled via `sections`; top-level `alpha` still overrides channel output.
- `ColorPicker` with `popover` and `inline` variants: HSVA saturation/brightness
  area, hue and alpha sliders, hex / RGB / HSL fields, presets, and recents.
- WCAG contrast guidance: live ratio, pass/fail badge, and the boundary curve
  rendered on a device-pixel canvas so the stroke stays anti-aliased and the
  fail-region dots stay circular at any aspect ratio.
- `contrastContent` — describes what the color is applied to, so `auto` resolves
  from text size and weight (large vs normal text) instead of silently meaning
  "graphics".
- Keyboard support everywhere: the area exposes its two axes as visually hidden
  range inputs (`role="group"` wrapper, the react-aria ColorArea pattern), and
  the sliders handle arrows, Shift, Home/End, and PageUp/PageDown.
- `DEFAULT_COLOR_PICKER_LABELS` / `resolveColorPickerLabels` so label defaults
  are inspectable instead of inlined.
- Composable parts (`ColorSwatch`, `ColorArea`, `ColorSlider`, `ContrastBar`,
  `ContrastCurveOverlay`) and the `useHexDraft` hook.

### Fixed

Carried over from the base implementation:

- AAA is no longer offered for graphics. WCAG 2.x defines AAA (1.4.6) for text
  only; non-text stays at 3:1 (1.4.11), the AAA menu entry is disabled, and the
  badge falls back to AA.
- Switching display format no longer calls `onChange`. Reformatting an unchanged
  color used to dirty consumer state and pollute undo history.
- Boundary lookup is O(1). Samples are stored on a uniform saturation grid, so
  painting the fail region no longer scans the whole point list per dot.
- Hue is quantised before the curve is rebuilt, so dragging the hue slider no
  longer recomputes ~2,700 contrast probes per frame.
- Pointer math clamps non-finite ratios, so a zero-sized container can no longer
  produce a `NaN` color.
- Hex draft state lives in one hook instead of being duplicated by the trigger
  row and the panel field.
- The swatch hairline dropped `mix-blend-overlay`, which made the edge vanish on
  mid-tones and diverged from the area/slider treatment.
