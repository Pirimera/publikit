import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'bun:test';
import { UI_CATEGORIES, PACKAGES, RECIPES } from 'publikit-catalog/catalog';
import { entryFolder, PACKAGE_ENTRIES, type PackageEntry } from 'publikit-catalog/entries';
import { DEMOS } from 'publikit-catalog/registry';
import { LOADED_DEMOS } from './demos';

type Exports = Record<string, unknown>;

const LOADERS: Record<PackageEntry, () => Promise<Exports>> = {
  '@publikit/activity': () => import('@publikit/activity'),
  '@publikit/ui': () => import('@publikit/ui'),
  '@publikit/ui/chart': () => import('@publikit/ui/chart'),
  '@publikit/ui/toast': () => import('@publikit/ui/toast'),
  '@publikit/block-editor/pack-kit': () => import('@publikit/block-editor/pack-kit'),
  '@publikit/block-editor': () => import('@publikit/block-editor'),
  '@publikit/bottomnavigation': () => import('@publikit/bottomnavigation'),
  '@publikit/colorpicker': () => import('@publikit/colorpicker'),
  '@publikit/dynamicbar': () => import('@publikit/dynamicbar'),
  '@publikit/filebrowser': () => import('@publikit/filebrowser'),
  '@publikit/filtersbar': () => import('@publikit/filtersbar'),
  '@publikit/generative': () => import('@publikit/generative'),
  '@publikit/gridlayout': () => import('@publikit/gridlayout'),
  '@publikit/hooks': () => import('@publikit/hooks'),
  '@publikit/imagepicker': () => import('@publikit/imagepicker'),
  '@publikit/liquid-glass': () => import('@publikit/liquid-glass'),
  '@publikit/live-activity': () => import('@publikit/live-activity'),
  '@publikit/media': () => import('@publikit/media'),
  '@publikit/media/engines': () => import('@publikit/media/engines'),
  '@publikit/navigationrail': () => import('@publikit/navigationrail'),
  '@publikit/rulebuilder': () => import('@publikit/rulebuilder'),
  '@publikit/timeline': () => import('@publikit/timeline'),
  '@publikit/utils': () => import('@publikit/utils'),
  '@publikit/views': () => import('@publikit/views'),
};

/**
 * PascalCase exports that are not something to look at, with the reason.
 * Keep it short: an export that renders belongs in a demo, not here.
 */
const NOT_VISUAL: Partial<Record<PackageEntry, Record<string, string>>> = {};

/** A component by its shape: a PascalCase function, or a memo / forwardRef / context object. */
function isComponent(name: string, value: unknown): boolean {
  if (!/^[A-Z][A-Za-z0-9]*$/.test(name) || /^[A-Z0-9]+$/.test(name)) {
    return false;
  }
  if (typeof value === 'function') {
    return true;
  }
  return typeof value === 'object' && value !== null && '$$typeof' in value;
}

const PACKAGES_DIR = path.resolve(import.meta.dirname, '../../../../packages');

describe('demo files', () => {
  it.each(LOADED_DEMOS)('$id is well formed', ({ folder, demo }) => {
    if (demo.kind === 'recipe') {
      expect(folder, 'a recipe lives in recipes/').toBe('recipes');
    } else {
      expect(entryFolder(demo.entry), 'a demo lives in the folder of the package it imports from').toBe(folder);
    }
    if (demo.kind === 'foundation') {
      expect(demo.covers, 'a foundation page covers no export').toEqual([]);
    } else {
      expect(demo.covers.length, 'covers at least one export').toBeGreaterThan(0);
    }
    expect(demo.stories.length, 'has at least one story').toBeGreaterThan(0);
    const names = demo.stories.map((story) => story.name);
    expect(new Set(names).size, 'story names are unique').toBe(names.length);
  });

  it.each(LOADED_DEMOS)('$id covers names its entry exports', async ({ demo }) => {
    const exported = await LOADERS[demo.entry]();
    const unknown = demo.covers.filter((name) => !(name in exported));
    expect(unknown, `not exported by ${demo.entry}`).toEqual([]);

    const lines = demo.imports ?? [];
    for (const line of lines) {
      const fromEntry = await LOADERS[line.entry]();
      const missing = line.names.filter((name) => !(name in fromEntry));
      expect(missing, `not exported by ${line.entry}`).toEqual([]);
    }
  });
});

describe('coverage', () => {
  it('lists an entry for every package', () => {
    const folders = readdirSync(PACKAGES_DIR, { withFileTypes: true })
      // A package is a folder with a package.json, as Bun reads the workspace glob.
      .filter((item) => item.isDirectory() && item.name !== 'cli')
      .filter((item) => existsSync(path.join(PACKAGES_DIR, item.name, 'package.json')))
      .map((item) => item.name)
      .sort();
    const listed = [...new Set(PACKAGE_ENTRIES.map(entryFolder))].sort();
    expect(listed).toEqual(folders);
  });

  it.each(PACKAGE_ENTRIES)('%s: every component is in a demo', async (entry) => {
    const exported = await LOADERS[entry]();
    const covered = new Set(LOADED_DEMOS.filter(({ demo }) => demo.entry === entry).flatMap(({ demo }) => demo.covers));
    const exempt = NOT_VISUAL[entry] ?? {};

    const missing = Object.keys(exported)
      .filter((name) => isComponent(name, exported[name]) && !covered.has(name) && !(name in exempt))
      .sort();
    expect(missing, `components of ${entry} without a demo`).toEqual([]);

    const stale = Object.keys(exempt).filter((name) => !(name in exported) || covered.has(name));
    expect(stale, `NOT_VISUAL entries of ${entry} that are gone or now covered`).toEqual([]);
  });

  it('places every ui demo in exactly one category, and names only demos that exist', () => {
    const placed = UI_CATEGORIES.flatMap((category) => category.demos);
    const uiDemos = DEMOS.filter((demo) => demo.folder === 'ui').map((demo) => demo.id);
    expect([...placed].sort()).toEqual([...uiDemos].sort());
    expect(new Set(placed).size).toBe(placed.length);
  });

  it('describes every package folder', () => {
    const described = PACKAGES.map((item) => item.folder).sort();
    const folders = [...new Set(DEMOS.map((demo) => demo.folder))].filter((folder) => folder !== 'recipes').sort();
    expect(described).toEqual(folders);
  });

  it('lists every recipe once, and only recipes', () => {
    const files = LOADED_DEMOS.filter((item) => item.folder === 'recipes');
    expect(files.map((item) => item.id).sort()).toEqual([...RECIPES.demos].sort());
    expect(new Set(RECIPES.demos).size).toBe(RECIPES.demos.length);
    expect(files.every((item) => item.demo.kind === 'recipe')).toBe(true);
    expect(LOADED_DEMOS.some((item) => item.demo.kind === 'recipe' && item.folder !== 'recipes')).toBe(false);
  });
});
