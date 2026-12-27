# Publikit brand kit

Read the [brand usage guidelines](./USAGE.md) before reusing these assets.

The mark, logos, colours and type of Publikit. Not a package: the website
reads from here (`favicon/` is its public folder, the logo SVGs are imported),
and package READMEs link to `svg/`.

## Mark

"Stacked window": component layers stacked on each other, with a front window
that holds a single button.

| File | Use |
|---|---|
| `svg/publikit-icon-light` | Default icon on a light surface |
| `svg/publikit-icon-dark` | On a dark surface |
| `svg/publikit-icon-mono-black` / `-mono-white` | One-colour print, engraving, system tray |
| `svg/publikit-icon-small-*` | 32 px and below (a simplified two-layer drawing) |
| `svg/publikit-logo-horizontal-*` | Site header, README, documentation top bar |
| `svg/publikit-logo-stacked-*` | Square spaces, covers, stickers |
| `svg/publikit-wordmark-*` | Where the icon is already visible |
| `svg/publikit-app-icon*` | App icon, npm / GitHub avatar |

`png/` has raster exports of the same files; `social/` the Open Graph
(1200×630) and GitHub social (1280×640) images; `favicon/` the favicon set and
web manifest, meant to be served from a site's root.

## Colours

| Name | Hex | HSL | Use |
|---|---|---|---|
| Indigo 600 | `#4F46E5` | `243 75% 59%` | Primary colour, "kit", button |
| Indigo 400 | `#9590EF` | `243 75% 75%` | Middle layer; "kit" and button on a dark surface |
| Indigo 200 | `#CAC8F7` | `243 75% 88%` | Back layer, inside the window |
| Ink | `#111418` | `214 17% 8%` | Front window, "publi" |
| Paper | `#F6F6F4` | `60 10% 96%` | Light surface |
| Dark back / mid | `#2A286A` / `#3C37A8` | `242 45% 29%` / `243 51% 44%` | Back and middle layer on a dark surface |

The [UI palette](../packages/ui/src/styles/palette.css) supplies the theme tokens used by the website.

## Type

- Logo: Space Grotesk SemiBold (600), letter spacing −0.03em. The SVG logos
  have the text as outlines, so they render right without the font.
- Text: Inter.

## Use

- Clear space: at least half the icon's height around the logo.
- Smallest size: horizontal logo 96 px wide; at 32 px and below use the `small`
  drawing or the favicon.
- Do not change the layer colours, add shadows or gradients to the icon, rotate
  the logo or squash it.
- The mono versions separate layers with gaps, not tones; no transparency.
