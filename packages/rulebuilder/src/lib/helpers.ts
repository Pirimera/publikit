import type { LogicOperator, Rule, RuleGroup, RuleGroupChildRef } from '../types';

let idCounter = 0;
const uid = (prefix: string): string => `${prefix}-${Date.now()}-${++idCounter}`;

export const toggleArrayValue = (arr: string[], item: string): string[] =>
  arr.includes(item) ? arr.filter((v) => v !== item) : [...arr, item];

export const normalizeToArray = (value: string | string[]): string[] =>
  Array.isArray(value) ? value : value ? [value] : [];

export const createNewRule = (): Rule => ({
  id: uid('rule'),
  field: '',
  condition: '',
  value: '',
});

export const createNewGroup = (): RuleGroup => {
  const rule = createNewRule();
  return {
    id: uid('group'),
    logic: [],
    rules: [rule],
    groups: [],
    order: [{ type: 'rule', id: rule.id }],
  };
};

/** A rule or nested group resolved in render order. */
export type RuleGroupChild =
  | { type: 'rule'; id: string; rule: Rule }
  | { type: 'group'; id: string; group: RuleGroup };

/**
 * Resolve a group's children in insertion order.
 *
 * Uses `order` when present and appends anything it does not reference, so
 * groups created before `order` existed still render every rule and subgroup.
 */
export const getGroupChildren = (group: RuleGroup): RuleGroupChild[] => {
  const rulesById = new Map(group.rules.map((rule) => [rule.id, rule]));
  const groupsById = new Map((group.groups ?? []).map((nested) => [nested.id, nested]));
  const children: RuleGroupChild[] = [];

  for (const ref of group.order ?? []) {
    if (ref.type === 'rule') {
      const rule = rulesById.get(ref.id);
      if (rule) {
        children.push({ type: 'rule', id: rule.id, rule });
        rulesById.delete(rule.id);
      }
      continue;
    }

    const nested = groupsById.get(ref.id);
    if (nested) {
      children.push({ type: 'group', id: nested.id, group: nested });
      groupsById.delete(nested.id);
    }
  }

  for (const rule of rulesById.values()) {
    children.push({ type: 'rule', id: rule.id, rule });
  }

  for (const nested of groupsById.values()) {
    children.push({ type: 'group', id: nested.id, group: nested });
  }

  return children;
};

const toChildRef = (child: RuleGroupChild): RuleGroupChildRef => ({
  type: child.type,
  id: child.id,
});

const normalizeLogic = (
  logic: LogicOperator[],
  childCount: number,
  fallback: LogicOperator
): LogicOperator[] => {
  const size = Math.max(0, childCount - 1);
  const next = logic.slice(0, size);
  while (next.length < size) {
    next.push(fallback);
  }
  return next;
};

const withChildren = (
  group: RuleGroup,
  children: RuleGroupChild[],
  fallbackLogic: LogicOperator
): RuleGroup => ({
  ...group,
  rules: children.filter((child) => child.type === 'rule').map((child) => child.rule),
  groups: children.filter((child) => child.type === 'group').map((child) => child.group),
  order: children.map(toChildRef),
  logic: normalizeLogic(group.logic, children.length, fallbackLogic),
});

/** Append a rule after the group's existing rules and nested groups. */
export const addRuleToGroup = (
  group: RuleGroup,
  rule: Rule = createNewRule(),
  logic: LogicOperator = 'AND'
): RuleGroup =>
  withChildren(group, [...getGroupChildren(group), { type: 'rule', id: rule.id, rule }], logic);

/** Append a nested group after the group's existing rules and nested groups. */
export const addNestedGroupToGroup = (
  group: RuleGroup,
  nestedGroup: RuleGroup = createNewGroup(),
  logic: LogicOperator = 'AND'
): RuleGroup =>
  withChildren(
    group,
    [...getGroupChildren(group), { type: 'group', id: nestedGroup.id, group: nestedGroup }],
    logic
  );

const removeChild = (group: RuleGroup, ref: RuleGroupChildRef, fallbackLogic: LogicOperator): RuleGroup => {
  const children = getGroupChildren(group);
  const index = children.findIndex((child) => child.type === ref.type && child.id === ref.id);
  if (index === -1) return group;

  const nextLogic = [...group.logic];
  if (nextLogic.length > 0) {
    nextLogic.splice(Math.max(0, index - 1), 1);
  }

  return withChildren(
    { ...group, logic: nextLogic },
    children.filter((_, i) => i !== index),
    fallbackLogic
  );
};

/** Remove a rule and the operator that joined it to its neighbour. */
export const removeRuleFromGroup = (
  group: RuleGroup,
  ruleId: string,
  logic: LogicOperator = 'AND'
): RuleGroup => removeChild(group, { type: 'rule', id: ruleId }, logic);

/** Remove a nested group and the operator that joined it to its neighbour. */
export const removeNestedGroupFromGroup = (
  group: RuleGroup,
  nestedGroupId: string,
  logic: LogicOperator = 'AND'
): RuleGroup => removeChild(group, { type: 'group', id: nestedGroupId }, logic);

/** Set the operator shown before the child at `childIndex`. */
export const setChildLogic = (
  group: RuleGroup,
  childIndex: number,
  logic: LogicOperator
): RuleGroup => {
  if (!Number.isInteger(childIndex) || childIndex < 1) return group;

  const nextLogic = normalizeLogic(group.logic, getGroupChildren(group).length, 'AND');
  if (childIndex - 1 >= nextLogic.length) return group;

  nextLogic[childIndex - 1] = logic;
  return { ...group, logic: nextLogic };
};

/** Patch a direct rule while preserving the group's ordering metadata. */
export const updateRuleInGroup = (
  group: RuleGroup,
  ruleId: string,
  updates: Partial<Rule>
): RuleGroup => {
  if (!group.rules.some((rule) => rule.id === ruleId)) return group;

  return {
    ...group,
    rules: group.rules.map((rule) =>
      rule.id === ruleId ? { ...rule, ...updates, id: rule.id } : rule
    ),
  };
};

/** Count every rule in a group tree, including rules inside nested groups. */
export const countGroupConditions = (group: RuleGroup): number =>
  group.rules.length +
  (group.groups ?? []).reduce(
    (total, nestedGroup) => total + countGroupConditions(nestedGroup),
    0
  );

export const updateGroupById = <G extends RuleGroup>(
  groups: G[],
  targetId: string,
  updater: (group: G) => G
): G[] => {
  for (const [index, group] of groups.entries()) {
    let next = group;
    if (group.id === targetId) {
      next = updater(group);
    } else if (group.groups?.length) {
      const children = updateGroupById(group.groups as G[], targetId, updater);
      if (children !== group.groups) next = { ...group, groups: children };
    }
    if (next !== group) {
      const result = groups.slice();
      result[index] = next;
      return result;
    }
  }
  return groups;
};
