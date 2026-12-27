import {
  DEFAULT_CONDITIONS_BY_TYPE,
  evaluateRuleGroups,
  isRuleComplete,
  normalizeRuleCondition,
  type Field,
  type RuleEvaluationOptions,
  type RuleGroup,
} from '@publikit/rulebuilder';
import type {
  AppFieldDefinition,
  CustomFilter,
  FilterColor,
  FilterFieldType,
  FilterState,
} from '../types';

/** Underscore condition ids — same contract as `@publikit/rulebuilder`. */
export const filterConditions: Record<FilterFieldType, string[]> = {
  text: DEFAULT_CONDITIONS_BY_TYPE.text ?? [],
  number: DEFAULT_CONDITIONS_BY_TYPE.number ?? [],
  date: DEFAULT_CONDITIONS_BY_TYPE.date ?? [],
  select: DEFAULT_CONDITIONS_BY_TYPE.select ?? [],
  multiSelect: DEFAULT_CONDITIONS_BY_TYPE.multiSelect ?? [],
  boolean: DEFAULT_CONDITIONS_BY_TYPE.boolean ?? [],
  tags: DEFAULT_CONDITIONS_BY_TYPE.tags ?? [],
};

/** Custom filter colour swatches; display names come from `FiltersBarLabels.colors`. */
export const filterColors: ReadonlyArray<{
  value: FilterColor;
  /** Solid swatch (dots). */
  class: string;
  /** Tinted background for chips that show the filter is applied. */
  fillClass: string;
}> = [
  { value: 'blue', class: 'bg-blue-500', fillClass: 'bg-blue-500/15' },
  { value: 'green', class: 'bg-green-500', fillClass: 'bg-green-500/15' },
  { value: 'purple', class: 'bg-purple-500', fillClass: 'bg-purple-500/15' },
  { value: 'orange', class: 'bg-orange-500', fillClass: 'bg-orange-500/15' },
  { value: 'red', class: 'bg-red-500', fillClass: 'bg-red-500/15' },
  { value: 'pink', class: 'bg-pink-500', fillClass: 'bg-pink-500/15' },
];

/** The bar's fields as rule builder fields, for the custom filter editor. */
export const appFieldsToRuleBuilderFields = (
  fields: readonly AppFieldDefinition[]
): Field[] =>
  fields.map((field) => ({
    id: field.id,
    name: field.name,
    type: field.type,
    options: field.options?.map((option) =>
      typeof option === 'string' ? option : option.value
    ),
    optionLabels: field.options?.reduce<Record<string, string>>((acc, option) => {
      if (typeof option !== 'string' && option.label) acc[option.value] = option.label;
      return acc;
    }, {}),
  }));

/** The part of the filter state that decides which custom filters apply. */
export type CustomFilterSelection = Pick<FilterState, 'customFilters' | 'activeCustomFilterIds'>;

/** Saved custom filters that are currently applied, in saved order. */
export function getActiveCustomFilters(selection: CustomFilterSelection | undefined): CustomFilter[] {
  const activeIds = selection?.activeCustomFilterIds;
  if (!activeIds?.length) return [];
  return (selection?.customFilters ?? []).filter((filter) => activeIds.includes(filter.id));
}

/**
 * Apply the active custom filters to a list. Saved but inactive filters are ignored;
 * several active filters combine with AND, like every other control in the bar.
 */
export const filterItemsByCustomFilters = <T>(
  items: readonly T[],
  selection: CustomFilterSelection | undefined,
  options: RuleEvaluationOptions<T> = {}
): T[] => {
  const active = getActiveCustomFilters(selection);
  if (!active.length) return [...items];
  return items.filter((item) =>
    active.every((filter) => evaluateRuleGroups(item, filter.groups, options))
  );
};

function completeGroup(group: RuleGroup, fields?: readonly Field[]): boolean {
  const nested = group.groups ?? [];
  if (!group.rules.length && !nested.length) return false;
  return group.rules.every((rule) => {
    if (!isRuleComplete(rule)) return false;
    if (!fields) return true;
    const field = fields.find((entry) => entry.id === rule.field);
    return field && filterConditions[field.type].some(
      (option) => normalizeRuleCondition(option) === normalizeRuleCondition(rule.condition)
    );
  }) && nested.every((child) => completeGroup(child, fields));
}

/** A blank OR operand passes draft evaluation, so require complete branches before saving. */
export function isCustomFilterSavable(
  filter: Pick<CustomFilter, 'name' | 'groups'>,
  fields?: readonly Field[],
): boolean {
  return !!filter.name.trim() && filter.groups.length > 0 &&
    filter.groups.every((group) => completeGroup(group, fields));
}
