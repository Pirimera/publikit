import { UI_CATEGORIES, PACKAGES, RECIPES } from './catalog';
import type { Demo } from './define-demo';

/** `catalog/demos/<folder>/<slug>.demo.tsx`, loaded on demand so one heavy package does not slow the rest. */
const modules = import.meta.glob<{ default: Demo }>('../demos/*/*.demo.tsx');

export interface DemoRef {
  /** `<folder>/<slug>`, e.g. `ui/alert-dialog`. Stable: used in URLs. */
  id: string;
  /** Package folder, e.g. `ui`. */
  folder: string;
  /** Sidebar label, from the file name: `alert-dialog` → `Alert Dialog`. */
  label: string;
  load: () => Promise<Demo>;
}

/** Words a file name cannot spell: `otp-input` → OTP Input, `ui-labels` → UI Labels. */
const SPELLINGS: Record<string, string> = { otp: 'OTP', ui: 'UI' };

function toLabel(slug: string): string {
  return slug
    .split('-')
    .map((word) => SPELLINGS[word] ?? word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function toRef(path: string, load: () => Promise<{ default: Demo }>): DemoRef {
  const match = /\/demos\/([^/]+)\/([^/]+)\.demo\.tsx$/.exec(path);
  if (!match) {
    throw new Error(`Demo file outside catalog/demos/<package>/<name>.demo.tsx: ${path}`);
  }
  const [, folder, slug] = match;
  return { id: `${folder}/${slug}`, folder, label: toLabel(slug), load: () => load().then((module) => module.default) };
}

export const DEMOS: readonly DemoRef[] = Object.entries(modules)
  .map(([path, load]) => toRef(path, load))
  .sort((a, b) => a.id.localeCompare(b.id));

const DEMO_BY_ID = new Map(DEMOS.map((demo) => [demo.id, demo]));

export function findDemo(id: string | null): DemoRef | undefined {
  return id === null ? undefined : DEMO_BY_ID.get(id);
}

export interface NavSection {
  /** `ui:<category>` or the package folder. */
  id: string;
  title: string;
  demos: DemoRef[];
}

/** Support packages with no visual chrome of their own (hooks, utils). */
export const LIBRARY_FOLDERS = new Set(['hooks', 'utils']);

export interface NavGroup {
  /**
   * `ui` = categorized `@publikit/ui` demos; `packages` = area UI packages;
   * `libraries` = hooks and utils.
   */
  id: 'ui' | 'packages' | 'libraries' | 'recipes';
  title: string;
  sections: NavSection[];
}

/** Stable id for a group's open/closed state in the sidebar. */
export function navGroupOpenId(groupId: NavGroup['id']): string {
  return `group:${groupId}`;
}

/**
 * The sidebar: `@publikit/ui` by category, then area packages, libraries, and recipes.
 * Demos missing from the catalog are dropped here and caught by the coverage test.
 */
function navigation(demos: readonly DemoRef[]): NavGroup[] {
  const byId = new Map(demos.map((demo) => [demo.id, demo]));
  const recipes: NavSection = {
    id: RECIPES.id,
    title: RECIPES.title,
    demos: RECIPES.demos.flatMap((id) => byId.get(id) ?? []),
  };
  const ui = UI_CATEGORIES.map((category) => ({
    id: `ui:${category.id}`,
    title: category.title,
    demos: category.demos.flatMap((id) => byId.get(id) ?? []),
  }));
  const toPackageSections = (folders: ReadonlySet<string> | null) =>
    PACKAGES.filter((item) => {
      if (item.folder === 'ui') return false;
      const isLibrary = LIBRARY_FOLDERS.has(item.folder);
      return folders === null ? !isLibrary : isLibrary;
    }).map((item) => ({
      id: item.folder,
      title: item.title,
      demos: demos.filter((demo) => demo.folder === item.folder),
    }));
  const keep = (sections: NavSection[]) => sections.filter((section) => section.demos.length > 0);
  return [
    { id: 'ui' as const, title: 'UI', sections: keep(ui) },
    { id: 'packages' as const, title: 'Packages', sections: keep(toPackageSections(null)) },
    { id: 'libraries' as const, title: 'Libraries', sections: keep(toPackageSections(LIBRARY_FOLDERS)) },
    { id: 'recipes' as const, title: 'Recipes', sections: keep([recipes]) },
  ].filter((group) => group.sections.length > 0);
}

/** The navigation, built once: the sidebar, search, overview and demo pages all read this. */
export const NAVIGATION: readonly NavGroup[] = navigation(DEMOS);

export interface DemoLocation {
  group: NavGroup;
  section: NavSection;
  /** The demos before and after this one, in sidebar order across sections. */
  previous?: DemoRef;
  next?: DemoRef;
}

const LOCATIONS = new Map<string, DemoLocation>();
{
  const ordered = NAVIGATION.flatMap((group) =>
    group.sections.flatMap((section) => section.demos.map((demo) => ({ group, section, demo }))),
  );
  ordered.forEach(({ group, section, demo }, index) => {
    LOCATIONS.set(demo.id, { group, section, previous: ordered[index - 1]?.demo, next: ordered[index + 1]?.demo });
  });
}

/** Where a demo sits in the navigation, and its neighbours. */
export function locateDemo(id: string): DemoLocation | undefined {
  return LOCATIONS.get(id);
}
