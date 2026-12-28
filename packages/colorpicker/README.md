# @publikit/colorpicker

Solid color picker for React, built on the UI SDK Color Picker parts of
`@publikit/ui`. Solid CSS colors in, sRGB hex out, with optional WCAG contrast guidance
drawn on the saturation / brightness area.

## Features

- **One UI SDK root** — saturation/brightness area, hue and alpha sliders, hex / RGB / HSL fields; a grey keeps its hue
- **Composite parts** — a `ColorPicker` root holds the color; `ColorPickerPopover` + `ColorPickerTrigger` + `ColorPickerContent` open the panel, `ColorPickerField` and `ColorPickerInputGroup` build the field row; `ColorPickerContent` without a popover is the panel in the page
- **Fits the viewport** — the popover flips when its side has no room, is never taller than the room it opened into, and its body scrolls between a fixed header and footer
- **WCAG guidance** — live contrast ratio plus the pass/fail boundary curve for the active category
- **Honest categories** — `auto` resolves from the content you describe; AAA is offered for text only
- **Keyboard operable** — arrow keys on the area and sliders (Shift steps by 10), Home/End/PageUp/PageDown; swatch lists are one tab stop each
- **EyeDropper** — used when the browser supports it, hidden otherwise
- **Random color** — dice control; with contrast enabled, a shield control picks a WCAG-safe random color
- **Copy** — copies the current formatted value to the clipboard
- **Harmony** — complementary / analogous / triad / split / tetradic swatches from the current color
- **Tints & shades** — light/dark ladder for the active color, mixed in oklab
- **Presets** — flat `string[]` or labeled groups for brand/theme tokens
- **Favorites** — star toggle; list storage is owned by the consumer
- **Dual preview** — live text + icon samples on the contrast surface (or muted)
- **Recents** — optional recent list pushed when the popover closes or focus leaves the picker
- **Section config** — every panel block toggled via `sections` (plus top-level `alpha`)
- **Slot overrides** — every surface reachable through `classNames`; every string through `labels`

## Installation

Install `@publikit/colorpicker` from npm. Pin all direct Publikit dependencies to the same version.
With `@publikit/cli` installed, run `publikit styles colorpicker` to list the CSS imports.

## External packages

| Package | Installed by | License | Used for |
|---|---|---|---|
| `@ui-sdk/core` | This package | Apache-2.0 | Color parsing, conversion and mixing (`@ui-sdk/core/color`); same pin as `@publikit/ui` |
| `lucide-react` | The app | ISC | Icons |
| `react` | The app | MIT | Runtime of the components |
| `react-dom` | The app | MIT | Peer of `@publikit/ui`, which this package draws with |

## Quick Start

```tsx
import {
  ColorPicker,
  ColorPickerContent,
  ColorPickerField,
  ColorPickerInputGroup,
  ColorPickerPopover,
  ColorPickerTrigger,
} from '@publikit/colorpicker';

// Swatch that opens the panel, with a hex field beside it
<ColorPicker value={color} onChange={setColor} alpha={false} className="flex items-center gap-2">
  <ColorPickerPopover>
    <ColorPickerTrigger />
    <ColorPickerContent />
  </ColorPickerPopover>
  <ColorPickerField />
</ColorPicker>;

// One field-like row with the swatch inside, named by a label
<label htmlFor="brand-color">Brand color</label>
<ColorPicker value={color} onChange={setColor} className="flex">
  <ColorPickerInputGroup>
    <ColorPickerPopover>
      <ColorPickerTrigger size="sm" />
      <ColorPickerContent side="left" align="start" />
    </ColorPickerPopover>
    <ColorPickerField id="brand-color" appearance="bare" />
  </ColorPickerInputGroup>
</ColorPicker>;

// Panel in the page, no trigger; hide individual sections
<ColorPicker value={color} onChange={setColor} aria-label="Accent color">
  <ColorPickerContent sections={{ fields: false, harmony: false, dualPreview: false }} />
</ColorPicker>;
```

## Contrast guidance

Pass `contrastAgainst` to turn on the contrast row and the boundary curve. The
curve marks where the picked color stops meeting the threshold; dots cover the
failing region.

```tsx
<ColorPickerContent
  contrastAgainst="#ffffff"
  contrastCategory="auto"
  contrastContent={{ type: 'text', fontSizePx: 14, fontWeight: 400 }}
  contrastLevel="AA"
/>
```

Supply the final **opaque** background as `contrastAgainst`. For a translucent
background, resolve it against the actual surface first. Without that information
the picker can show the preview but cannot report a ratio or suggest a safe color.

The picker composites the emitted foreground over that surface in sRGB and uses
[WCAG relative luminance](https://www.w3.org/TR/WCAG22/#dfn-relative-luminance).
The pass decision uses the unrounded ratio. The panel truncates the reading to
two decimals so a near miss stays below the target. On a mid-tone surface both
dark and light colors can pass. The dotted band follows both boundaries and
the current opacity, including when the entire area fails. The shield checks
the final hex color and becomes unavailable when the target cannot be met.
The preview shows the actual selection, including low-contrast combinations.

### Categories and levels

| Category | AA | AAA |
|----------|-----|-----|
| Normal text | 4.5 : 1 | 7 : 1 |
| Large text (≥24px, or ≥14pt bold, about 18.67px) | 3 : 1 | 4.5 : 1 |
| Graphics / non-text | 3 : 1 | not defined by WCAG |
| Auto | resolved from `contrastContent` | resolved from `contrastContent` |

WCAG 2.x defines AAA (1.4.6) for text only, so the AAA option is disabled when
the category resolves to graphics and the badge falls back to AA.

## API

### `ColorPicker` (root)

| Prop | Type | Default | Notes |
|------|------|---------|-------|
| `value` / `onChange` | `string` / `(value: string) => void` | — | `value` takes a concrete color supported by the SDK parser (resolve CSS variables in the host); `onChange` always emits hex (`#rrggbb`, `#rrggbbaa` below full opacity) |
| `children` | `ReactNode` | — | The parts below, in any layout |
| `alpha` | `boolean` | `true` | Set to `false` to emit only opaque colors. To hide the controls while preserving opacity, use `sections={{ alpha: false }}` |
| `format` / `onFormatChange` | `ColorFormat` | `'hex'` | Which fields the panel shows (hex, RGB or HSL); never changes the value |
| `disabled` | `boolean` | `false` | Disables every part |
| `favoriteColors` / `onFavoriteColorsChange` / `maxFavorites` | `string[]` / … | — / — / `12` | Star control appears when the change callback is set |
| `recentColors` / `onRecentColorsChange` / `maxRecent` | `string[]` / … | — / — / `8` | Pushed when the popover closes or focus leaves the picker |
| `labels` | `Partial<ColorPickerLabels>` | provider, then English | Wins over `ColorPickerLabelsProvider` |
| `id` / `aria-*` / `className` | | — | On the root group (name it when the panel sits in the page) |

### Parts

| Part | Props | Notes |
|------|-------|-------|
| `ColorPickerPopover` | `open` / `defaultOpen` / `onOpenChange` | Popover state |
| `ColorPickerTrigger` | `size` (`'default' \| 'sm'`), `render`, `id`, `aria-label`, `aria-labelledby`, `className` | Swatch button; `render` swaps in your own trigger. Named `labels.swatch` unless you name it |
| `ColorPickerContent` | `side` (`'bottom'`), `align` (`'start'`), `sideOffset`, `alignOffset`, `anchor`, `collisionPadding`, `initialFocus` | Placement, when inside `ColorPickerPopover`; elsewhere it renders in place |
| | `sections`, `presets`, `contrastAgainst`, `contrastCategory` / `contrastContent` / `contrastLevel` (+ change callbacks), `header`, `footer`, `classNames` | Panel content; `header` / `footer` stay put while the body scrolls |
| `ColorPickerField` | `appearance` (`'soft' \| 'bare'`), `id`, `aria-label`, `aria-labelledby`, `className` | Hex field; `bare` drops its chrome for `ColorPickerInputGroup` |
| `ColorPickerInputGroup` | `className` | Field-like row around a small trigger and a bare field |

`sections` toggles `area`, `fields`, `hue`, `alpha`, `preview`, `dualPreview`,
`contrast`, `eyedropper`, `random`, `copy`, `harmony`, `tintsShades`,
`presets`, `recent`, `favorites` (all on by default; the root `alpha={false}`
wins over `sections.alpha`). Contrast category defaults to `'normal-text'`,
level to `'AA'`; each is controlled when paired with its change callback.

## Accessibility

- The picker is a UI SDK Color Picker root (`role="group"`). The
  saturation/brightness area is one two-axis slider thumb; hue and alpha are
  sliders. UI SDK writes their `aria-valuetext` in English until
  [vercel-labs/ui#686](https://github.com/vercel-labs/ui/issues/686) ships.
- RGB / HSL channel fields carry full names (`labels.red`, …) and show short
  tags (`labels.redShort`, …) as decoration.
- Swatch strips are listboxes with the current color selected; harmony modes
  are a toggle group; the contrast menu uses radio items.
- All strings come from `labels`; nothing user-facing is hardcoded past the
  English defaults. Composite strings are templates with `{name}`
  placeholders. Mount `ColorPickerLabelsProvider` once near the app root to
  translate every picker below it; a component's own `labels` still wins.

## Composition boundary

The package edits one solid color. The consumer owns paint stacks, gradients,
images, style libraries and persistence. Equivalent CSS colors share a swatch
and a favorite entry. A field committed on blur saves its new value to recents.

## Exports

Components: `ColorPicker`, `ColorPickerPopover`, `ColorPickerTrigger`,
`ColorPickerContent`, `ColorPickerField`, `ColorPickerInputGroup` (and their
`*Props` types).

Labels: `ColorPickerLabelsProvider` (app-wide translated defaults),
`useColorPickerLabels(labels?)` (defaults, then provider, then the argument)
and `DEFAULT_COLOR_PICKER_LABELS`.

Types: `ColorPickerProps`, `ColorPickerLabels`, `ColorPickerSections`,
`ColorPickerClassNames`, `ColorFormat`, `ColorPresets`,
`ColorPresetGroup`, `ContrastCategory`, `ContrastContent`, `ContrastLevel`.

To build a different picker, compose the `ColorPicker*` parts of
`@publikit/ui`; for color math use `@ui-sdk/core/color`.
