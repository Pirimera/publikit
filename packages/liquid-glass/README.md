# @publikit/liquid-glass

WebGL2 glass for positioned elements. Publikit ships the surface engine from [Liquid Glass UI v4.0.5](https://github.com/bilalgursen/liquid-glass/tree/2107a389cc0afecacc98e94c3ebb935123eea4d9), under MIT. React and React DOM are the only peers. The layer supplies its own drawing styles. The host supplies its shape, layout, text and fallback.

## Usage

```tsx
import { GlassLayer } from '@publikit/liquid-glass';

<div data-glass-host="" className="relative rounded-full bg-white/90 px-4 py-2 text-slate-950 backdrop-blur-2xl dark:bg-slate-950/90 dark:text-white">
  <GlassLayer swell={false} blur={3} />
  <span>{label}</span>
</div>
```

Place `GlassLayer` first inside a positioned `data-glass-host`. Keep keyboard focus, names, events and actions on the host. The canvas ignores pointer events and is hidden from assistive technology. Use `swell={false}` on containers holding controls. Use `pull={false}` for buttons that should stay in place while pressed.

| Choice | Result |
| --- | --- |
| `surface="liquid"` | Bare layer default. Tune the edge, tint, blur and light with `optics`, `tint` and `blur`. |
| `surface="frosted"` | Diffuse the backdrop. `look={{ amount: 0.7, adaptive: true }}` adapts it to the content behind it. |
| `surface="hybrid"` | Frost to the edge with light following the pointer. |
| `surface="clear"` | Refract a sharp backdrop. Set `look.adaptive` to adjust to the background. |
| `material="tinted"` | Draw with the host's solid CSS fill. A gradient stays in CSS. |

The default `material="clear"` reads the backdrop. Scope it with `backdrop` (a matching ancestor selector). If the selector matches no ancestor, the engine uses the document body. Use `except` or `data-glass-skip` for content to exclude. The DOM painter approximates the page and can reload images. Shadows, pseudo-elements, filters and rotated content may differ. Use `live` only when the backdrop actually moves.

The CSS fill, border, shadow and backdrop filter stay until the first frame. They return on context loss. Check `data-glass-ready` before applying any `data-glass-tone` colour overrides because tone can survive a lost context. Keep text readable in both states. The engine respects reduced motion for its springs and pull gestures. `disabled` leaves the host in CSS. It does not disable the host's own interactions.

The public types include `GlassLayerProps`, `GlassMaterial`, `GlassSurface`, `GlassLook`, `GlassDroplet` and `GlassOptics`. See [the examples](../../catalog/demos/liquid-glass/glass-layer.demo.tsx).

## External packages

| Package | Installed by | License | Used for |
|---|---|---|---|
| `react` | The app | MIT | The `GlassLayer` component |
| `react-dom` | The app | MIT | Mounts the component |

## Vendored source

| | |
|---|---|
| Upstream | `https://github.com/bilalgursen/liquid-glass`, `src/components/liquid-glass/` |
| Commit | `2107a389cc0afecacc98e94c3ebb935123eea4d9` (2026-12-25, kit v4.0.5) |
| Files | `engine.ts`, `glass-layer.tsx`, `dom-snapshot.ts`, `glass-adapt.ts`, `glass-surface.tsx` |
| Licences | Upstream root `LICENSE` in `src/vendor/LICENSE` and additional credits in [NOTICE](NOTICE) |

Keep the vendor files byte-for-byte identical to the pinned commit. Tune through props and put any local integration code outside `src/vendor/`.

For an upgrade, compare the import graph and credits, copy the required files and upstream licence, and update this pin, the changelog, NOTICE and the source checksums. Run the package tests and type checks, the Dynamic Bar tests, the browser checks and the archive inspection. ESLint excludes third-party code. TypeScript checks it. Keep the upstream kit's interactive controls outside this surface package.
