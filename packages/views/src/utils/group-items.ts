import { getDateGroup } from '@publikit/utils';

export interface ItemGroup<T> {
  id: string;
  items: T[];
}

/** Groups in the order their ids first appear. */
export function groupByKey<T>(items: readonly T[], groupBy: (item: T) => string): ItemGroup<T>[] {
  const groups: ItemGroup<T>[] = [];
  const byId = new Map<string, ItemGroup<T>>();
  for (const item of items) {
    const id = groupBy(item);
    let group = byId.get(id);
    if (!group) {
      group = { id, items: [] };
      byId.set(id, group);
      groups.push(group);
    }
    group.items.push(item);
  }
  return groups;
}

/** Date-bucket id (`upcoming`, `today`, `yesterday`, …). A missing or invalid date is `undated`. */
export function dateGroupId(date: Date | null): string {
  return date && !Number.isNaN(date.getTime()) ? getDateGroup(date) : 'undated';
}

export type FlatGroupRow<T> =
  | { kind: 'header'; id: string; count: number }
  | { kind: 'item'; item: T };

/** Headers plus the items of groups that are not collapsed. Without `groupBy`, every item is a row. */
export function flattenGroups<T extends { id: string }>(
  items: readonly T[],
  groupBy: ((item: T) => string) | undefined,
  collapsed: readonly string[],
): FlatGroupRow<T>[] {
  if (!groupBy) return items.map((item) => ({ kind: 'item', item }));
  const hidden = new Set(collapsed);
  const rows: FlatGroupRow<T>[] = [];
  for (const group of groupByKey(items, groupBy)) {
    rows.push({ kind: 'header', id: group.id, count: group.items.length });
    if (hidden.has(group.id)) continue;
    for (const item of group.items) rows.push({ kind: 'item', item });
  }
  return rows;
}
