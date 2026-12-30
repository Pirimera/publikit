/**
 * Every import path the Publikit packages publish components from. A demo
 * names the one its components come from; the coverage test loads each and
 * checks that all its components appear in a demo.
 */
export const PACKAGE_ENTRIES = [
  '@publikit/activity',
  '@publikit/ui',
  '@publikit/ui/chart',
  '@publikit/ui/toast',
  '@publikit/block-editor',
  '@publikit/block-editor/pack-kit',
  '@publikit/bottomnavigation',
  '@publikit/colorpicker',
  '@publikit/dynamicbar',
  '@publikit/filebrowser',
  '@publikit/filtersbar',
  '@publikit/generative',
  '@publikit/gridlayout',
  '@publikit/hooks',
  '@publikit/imagepicker',
  '@publikit/liquid-glass',
  '@publikit/live-activity',
  '@publikit/media',
  '@publikit/media/engines',
  '@publikit/navigationrail',
  '@publikit/rulebuilder',
  '@publikit/timeline',
  '@publikit/utils',
  '@publikit/views',
] as const;

export type PackageEntry = (typeof PACKAGE_ENTRIES)[number];

/** `@publikit/ui/chart` → `ui`: the folder under `catalog/demos/` its demos live in. */
export function entryFolder(entry: PackageEntry): string {
  return entry.split('/')[1];
}
