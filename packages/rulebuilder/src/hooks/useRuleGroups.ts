import { useMemo, useState } from 'react';
import {
  addNestedGroupToGroup,
  addRuleToGroup,
  createNewGroup,
  removeNestedGroupFromGroup,
  removeRuleFromGroup,
  setChildLogic,
  updateGroupById,
  updateRuleInGroup,
} from '../lib/helpers';
import type { RuleBuilderProps } from '../components/RuleBuilder';
import type { RuleGroup } from '../types';

export type RuleBuilderControlledProps = Pick<
  RuleBuilderProps,
  | 'groups'
  | 'onAddRule'
  | 'onDeleteRule'
  | 'onUpdateRule'
  | 'onLogicChange'
  | 'onAddNestedGroup'
  | 'onDeleteNestedGroup'
  | 'onAddGroup'
>;

export type RuleGroupHandlers = Omit<RuleBuilderControlledProps, 'groups' | 'onAddGroup'>;

type GroupUpdater = (groupId: string, updater: (group: RuleGroup) => RuleGroup) => void;

/**
 * Wire the six RuleBuilder mutation callbacks from a single group-by-id updater.
 * Use when groups live in parent state (filters dialog, visibility editor, …).
 */
export function bindRuleGroupHandlers(update: GroupUpdater): RuleGroupHandlers {
  return {
    onAddRule: (groupId) => update(groupId, (group) => addRuleToGroup(group)),
    onDeleteRule: (groupId, ruleId) => update(groupId, (group) => removeRuleFromGroup(group, ruleId)),
    onUpdateRule: (groupId, ruleId, updates) =>
      update(groupId, (group) => updateRuleInGroup(group, ruleId, updates)),
    onLogicChange: (groupId, childIndex, logic) =>
      update(groupId, (group) => setChildLogic(group, childIndex, logic)),
    onAddNestedGroup: (groupId) => update(groupId, (group) => addNestedGroupToGroup(group)),
    onDeleteNestedGroup: (groupId, nestedGroupId) =>
      update(groupId, (group) => removeNestedGroupFromGroup(group, nestedGroupId)),
  };
}

/**
 * Controlled RuleBuilder state: groups, the six mutation handlers, and
 * `onAddGroup` (appends a seeded top-level group — also used by the empty state).
 */
export function useRuleGroups(
  initial: RuleGroup[] | (() => RuleGroup[])
): RuleBuilderControlledProps {
  const [groups, setGroups] = useState(initial);

  const handlers = useMemo(() => {
    const update: GroupUpdater = (groupId, updater) => {
      setGroups((current) => updateGroupById(current, groupId, updater));
    };
    return {
      onAddGroup: () => setGroups((current) => [...current, createNewGroup()]),
      ...bindRuleGroupHandlers(update),
    };
  }, []);

  return useMemo(() => ({ groups, ...handlers }), [groups, handlers]);
}
