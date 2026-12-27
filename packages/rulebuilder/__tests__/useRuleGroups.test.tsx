import { describe, expect, it } from 'bun:test';
import { act, renderHook } from '@testing-library/react';
import { createNewGroup, useRuleGroups } from '../src';

describe('useRuleGroups', () => {
  it('wires add and delete rule handlers against local group state', () => {
    const { result } = renderHook(() => useRuleGroups(() => [createNewGroup()]));
    const groupId = result.current.groups[0].id;
    const update = result.current.onUpdateRule;
    const initialRuleCount = result.current.groups[0].rules.length;

    act(() => {
      result.current.onAddRule(groupId);
    });
    expect(result.current.groups[0].rules).toHaveLength(initialRuleCount + 1);

    expect(result.current.onUpdateRule).toBe(update);
    const ruleId = result.current.groups[0].rules[0].id;
    act(() => {
      result.current.onDeleteRule(groupId, ruleId);
    });
    expect(result.current.groups[0].rules).toHaveLength(initialRuleCount);
  });

  it('seeds a top-level group through onAddGroup', () => {
    const { result } = renderHook(() => useRuleGroups([]));
    expect(result.current.groups).toHaveLength(0);

    act(() => {
      result.current.onAddGroup?.();
    });
    expect(result.current.groups).toHaveLength(1);
    expect(result.current.groups[0].rules).toHaveLength(1);
  });
});
