import { PACKAGES, RECIPES, UI_CATEGORIES } from 'publikit-catalog/catalog';
import type { Demo } from './catalog';
import type { Labels } from './content/website';

export interface Group {
  id: string;
  label: string;
  items: [id: string, name: string][];
}
export interface Section {
  title: string;
  groups: Group[];
}

// Use the catalog order and stable ids without importing the demo loaders into the site.
export function navigation(demos: Demo[], w: Labels): Section[] {
  const rows = new Map(demos.map(demo => [demo.id, demo.title]));
  function group(id: string, label: string, ids: readonly string[]): Group {
    if (!label) throw Error('Missing group label for ' + id);
    return { id, label, items: ids.map(key => {
      const name = rows.get(key);
      if (!name) throw Error('Missing demo ' + key);
      rows.delete(key);
      return [key, name];
    }) };
  }
  const groups = PACKAGES.filter(pkg => pkg.folder !== 'ui').map(pkg =>
    group(pkg.folder, pkg.title, demos.filter(row => row.id.startsWith(pkg.folder + '/')).map(row => row.id)));
  const library = (item: Group) => item.id === 'utils' || item.id === 'hooks';
  const sections = [
    { title: w.ui, groups: UI_CATEGORIES.map(cat => group(cat.id, w[cat.id as keyof Labels], cat.demos)) },
    { title: w.packages, groups: groups.filter(item => !library(item)) },
    { title: w.libraries, groups: [...groups.filter(library), group('recipes', w.recipe, RECIPES.demos)] },
  ];
  if (rows.size) throw Error('Demos missing from navigation: ' + [...rows.keys()].join(', '));
  return sections;
}
