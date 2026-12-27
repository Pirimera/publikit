import { describe, expect, it } from 'bun:test';
import type { Field, RuleGroup } from '../src/types';
import { evaluateRuleGroup } from '../src/lib/evaluate';
import fixtures from '../fixtures/evaluate-cases.json';

describe('evaluate golden fixtures', () => {
  it.each(fixtures.cases)('$id', (fixture) => {
    const result = evaluateRuleGroup(fixture.item, fixture.group as RuleGroup, {
      fields: fixture.fields as Field[],
      strict: 'strict' in fixture ? Boolean(fixture.strict) : undefined,
    });
    expect(result).toBe(fixture.expected);
  });
});
