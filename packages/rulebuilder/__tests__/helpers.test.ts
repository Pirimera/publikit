import { describe, it, expect } from 'bun:test';
import {
  addNestedGroupToGroup,
  addRuleToGroup,
  createNewGroup,
  createNewRule,
  countGroupConditions,
  getGroupChildren,
  removeNestedGroupFromGroup,
  removeRuleFromGroup,
  setChildLogic,
  updateGroupById,
  updateRuleInGroup,
  toggleArrayValue,
  normalizeToArray,
} from '../src/lib/helpers';

describe('rulebuilder helpers', () => {
  it('keeps same-id rules and subgroups distinct when resolving and removing children', () => {
    const seed = createNewGroup();
    const nested = { ...createNewGroup(), id: seed.rules[0].id };
    const group = addNestedGroupToGroup(seed, nested, 'OR');
    expect(getGroupChildren(group).map((child) => child.type)).toEqual(['rule', 'group']);
    expect(removeRuleFromGroup(group, nested.id).groups).toEqual([nested]);
    expect(removeNestedGroupFromGroup(group, nested.id).rules).toEqual(seed.rules);
    expect(removeNestedGroupFromGroup(seed, nested.id)).toBe(seed);
  });

  it('preserves rule identity, skips invalid indices and keeps untouched subtrees stable', () => {
    const a = addRuleToGroup(createNewGroup());
    const b = createNewGroup();
    const groups = [a, b];
    expect(setChildLogic(a, NaN, 'OR')).toBe(a);
    expect(setChildLogic(a, 1.5, 'OR')).toBe(a);
    expect(updateGroupById(groups, 'missing', createNewGroup)).toBe(groups);
    const updated = updateGroupById(groups, a.id, (group) =>
      updateRuleInGroup(group, a.rules[0].id, { id: 'replacement', value: 'x' }));
    expect(getGroupChildren(updated[0])[0].id).toBe(a.rules[0].id);
    expect(updated[1]).toBe(b);
  });

  it('creates a new rule with empty field and condition', () => {
    const rule = createNewRule();
    expect(rule.id).toMatch(/^rule-/);
    expect(rule.field).toBe('');
    expect(rule.condition).toBe('');
    expect(rule.value).toBe('');
  });

  it('creates a new group with one rule', () => {
    const group = createNewGroup();
    expect(group.id).toMatch(/^group-/);
    expect(group.rules).toHaveLength(1);
    expect(group.logic).toEqual([]);
    expect(group.groups).toEqual([]);
    expect(group.order).toEqual([{ type: 'rule', id: group.rules[0].id }]);
  });

  it('appends children in insertion order', () => {
    const group = addRuleToGroup(addNestedGroupToGroup(createNewGroup()));

    expect(getGroupChildren(group).map((child) => child.type)).toEqual(['rule', 'group', 'rule']);
    expect(group.logic).toEqual(['AND', 'AND']);
  });

  it('falls back to rules then groups without an order', () => {
    const group = createNewGroup();
    const nested = createNewGroup();
    group.groups = [nested];
    delete group.order;

    expect(getGroupChildren(group).map((child) => child.type)).toEqual(['rule', 'group']);
  });

  it('drops the neighbouring operator when a child is removed', () => {
    const group = addRuleToGroup(addNestedGroupToGroup(createNewGroup()));
    const nestedGroupId = group.groups?.[0]?.id;
    if (!nestedGroupId) throw new Error('expected a nested group');

    const withoutGroup = removeNestedGroupFromGroup(group, nestedGroupId);
    expect(getGroupChildren(withoutGroup).map((child) => child.type)).toEqual(['rule', 'rule']);
    expect(withoutGroup.logic).toHaveLength(1);

    const withoutFirstRule = removeRuleFromGroup(withoutGroup, withoutGroup.rules[0].id);
    expect(withoutFirstRule.rules).toHaveLength(1);
    expect(withoutFirstRule.logic).toEqual([]);
  });

  it('sets the operator before a child', () => {
    const group = setChildLogic(addRuleToGroup(createNewGroup()), 1, 'OR');
    expect(group.logic).toEqual(['OR']);

    expect(setChildLogic(group, 0, 'AND').logic).toEqual(['OR']);
    expect(setChildLogic(group, 5, 'AND').logic).toEqual(['OR']);
  });

  it('updates nested groups by id', () => {
    const parent = createNewGroup();
    const child = createNewGroup();
    parent.groups = [child];

    const updated = updateGroupById([parent], child.id, (group) => ({
      ...group,
      rules: [...group.rules, createNewRule()],
    }));

    expect(updated[0].groups?.[0].rules).toHaveLength(2);
  });

  it('updates a direct rule without changing child order', () => {
    const group = addNestedGroupToGroup(createNewGroup());
    const originalOrder = group.order;
    const ruleId = group.rules[0].id;
    const updated = updateRuleInGroup(group, ruleId, {
      field: 'status',
      condition: 'is',
      value: 'published',
    });

    expect(updated.rules[0]).toMatchObject({
      id: ruleId,
      field: 'status',
      condition: 'is',
      value: 'published',
    });
    expect(updated.order).toBe(originalOrder);
    expect(updateRuleInGroup(group, 'missing', { value: 'x' })).toBe(group);
  });

  it('counts rules recursively across nested groups', () => {
    const grandchild = addRuleToGroup(createNewGroup());
    const child = addNestedGroupToGroup(createNewGroup(), grandchild);
    const root = addNestedGroupToGroup(addRuleToGroup(createNewGroup()), child);

    expect(countGroupConditions(root)).toBe(5);
  });

  it('toggles array values', () => {
    expect(toggleArrayValue(['a'], 'b')).toEqual(['a', 'b']);
    expect(toggleArrayValue(['a', 'b'], 'b')).toEqual(['a']);
  });

  it('normalizes scalar and array values', () => {
    expect(normalizeToArray('x')).toEqual(['x']);
    expect(normalizeToArray(['a', 'b'])).toEqual(['a', 'b']);
    expect(normalizeToArray('')).toEqual([]);
  });
});
