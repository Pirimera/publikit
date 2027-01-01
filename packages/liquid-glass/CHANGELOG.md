# Changelog

## 2.2.0

No changes in this release.

## 2.1.0

No changes in this release.

## 2.0.0

### Patch Changes

- 680e107: Review the 2.x migration guide in `docs/migration.md` inside the installed package. The README lists exact install commands, peer versions and any required Tailwind imports.
- 5639269: Link each package to its source directory, README and shared issue tracker in Pirimera/publikit. Catalogs record the checkout commit.

## 2.0 migration notes

These notes describe changes in the source tree before the first coordinated 2.x release. See the [migration guide](../../docs/migration.md) for upgrade steps.

- Update the surface engine from kit v3.4 to [v4.0.5](https://github.com/bilalgursen/liquid-glass/commit/2107a389cc0afecacc98e94c3ebb935123eea4d9). Include the adaptive backdrop and surface modules, their MIT credits and the `GlassLook`, `GlassSurface` and `GlassDroplet` types.
- Show liquid, clear, frosted, hybrid and tinted glass with CSS fallbacks in the examples. Verify reduced motion and WebGL context loss in the browser.
- Standalone styling instructions no longer require the UI palette.

## Initial integration

- Vendor the Liquid Glass UI engine (`engine.ts`, `glass-layer.tsx`, `dom-snapshot.ts`) at upstream commit `03e26e0` (kit v3.4) and export `GlassLayer`.
