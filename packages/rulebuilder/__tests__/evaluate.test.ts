import { describe, expect, it } from 'bun:test';
import type { Field, RuleGroup } from '../src/types';
import {
  evaluateRuleGroup,
  evaluateRuleGroups,
  getDefaultRuleFieldValue,
  isRuleComplete,
  normalizeRuleCondition,
} from '../src/lib/evaluate';

const fields: Field[] = [
  { id: 'title', name: 'Title', type: 'text' },
  { id: 'score', name: 'Score', type: 'number' },
  { id: 'published_at', name: 'Published', type: 'date' },
  { id: 'status', name: 'Status', type: 'select' },
  { id: 'tags', name: 'Tags', type: 'tags' },
  { id: 'featured', name: 'Featured', type: 'boolean' },
];

const createGroup = (
  rules: RuleGroup['rules'],
  logic: RuleGroup['logic'] = rules.slice(1).map((): 'AND' => 'AND')
): RuleGroup => ({
  id: 'group',
  rules,
  logic,
  order: rules.map((rule) => ({ type: 'rule', id: rule.id })),
});

describe('rule evaluator', () => {
  const matches = (field: string, actual: unknown, condition: string, value: string | string[]) =>
    evaluateRuleGroup({ [field]: actual }, createGroup([{ id: 'r', field, condition, value }]), { fields });

  it('rejects an unknown operator even on an unfinished row', () => {
    expect(matches('title', 'news', 'typo', '')).toBe(false);
    expect(isRuleComplete({ id: 'r', field: 'title', condition: 'typo', value: 'news' })).toBe(false);
    expect(matches('score', 21, 'contains', '2')).toBe(false);
    expect(matches('title', '21', 'between', ['20', '22'])).toBe(false);
  });

  it('does not convert missing or non-numeric values to zero', () => {
    for (const actual of [null, '', ' ', false, [], ['0']]) {
      expect(matches('score', actual, 'equals', '0')).toBe(false);
      expect(matches('score', actual, 'lt', '1')).toBe(false);
    }
    expect(matches('score', '0', 'equals', '0')).toBe(true);
  });

  it('rejects rolled-over days, handles invalid dates and compares early years in UTC', () => {
    expect(matches('published_at', '2026-03-02', 'equals', '2026-02-30')).toBe(false);
    expect(matches('published_at', '2026-02-30T09:00:00Z', 'after', '2026-01-01')).toBe(false);
    expect(matches('published_at', new Date(NaN), 'is_empty', '')).toBe(true);
    expect(matches('published_at', '0099-12-31', 'before', '0100-01-01')).toBe(true);
    expect(matches('published_at', '2026-03-01T01:00:00+03:00', 'equals', '2026-02-28')).toBe(true);
  });

  it('unwraps domain objects in a list', () => {
    expect(matches('tags', [{ id: 'a', name: 'Alpha' }, { code: 'b' }], 'includes_all', ['a', 'b'])).toBe(true);
  });

  it('honors the fixed condition even when a saved rule has another operator', () => {
    const group = createGroup([{ id: 'r', field: 'score', condition: 'lt', value: '2' }]);
    expect(evaluateRuleGroup({ score: 3 }, group, {
      fields: [{ id: 'score', name: 'Score', type: 'number', staticCondition: 'gt' }],
    })).toBe(true);
  });

  it('short-circuits individual joins and continues with the next operator', () => {
    const reads: string[] = [];
    const group = createGroup(['a', 'b', 'c'].map((field) => ({
      id: field, field, condition: 'is', value: 'a',
    })), ['OR', 'AND']);
    expect(evaluateRuleGroup({}, group, {
      getFieldValue: (_, field) => { reads.push(field.id); return field.id; },
    })).toBe(false);
    expect(reads).toEqual(['a', 'c']);
  });

  it('normalizes UI and machine condition names', () => {
    expect(normalizeRuleCondition('is not one of')).toBe('not_in');
    expect(normalizeRuleCondition('contains_any')).toBe('includes_any');
    expect(normalizeRuleCondition('greater than or equal')).toBe('greater_than_or_equal');
    expect(normalizeRuleCondition('is blank')).toBe('is_empty');
    expect(normalizeRuleCondition('not_empty')).toBe('is_not_empty');
    expect(normalizeRuleCondition('unsupported')).toBeNull();
  });

  it('evaluates text, number, date, set, and boolean values', () => {
    const item = {
      title: 'Breaking News',
      score: 10,
      publishedAt: '2026-07-30T15:00:00Z',
      status: { code: 'published' },
      tags: ['News', 'Tech'],
      featured: true,
    };
    const group = createGroup([
      { id: 'title', field: 'title', condition: 'contains', value: 'breaking' },
      { id: 'score', field: 'score', condition: 'greater than', value: '5' },
      { id: 'date', field: 'published_at', condition: 'equals', value: '2026-07-30' },
      { id: 'status', field: 'status', condition: 'is', value: 'published' },
      { id: 'tags', field: 'tags', condition: 'contains all', value: ['news', 'tech'] },
      { id: 'featured', field: 'featured', condition: 'is', value: 'true' },
    ]);

    expect(evaluateRuleGroup(item, group, { fields })).toBe(true);
  });

  it('evaluates ordered logic and nested groups recursively', () => {
    const nested = createGroup([
      { id: 'nested-rule', field: 'tags', condition: 'contains any', value: ['urgent'] },
    ]);
    nested.id = 'nested';

    const group: RuleGroup = {
      ...createGroup(
        [
          { id: 'first', field: 'status', condition: 'is', value: 'draft' },
          { id: 'second', field: 'score', condition: 'greater than', value: '100' },
        ],
        ['AND', 'OR']
      ),
      groups: [nested],
      order: [
        { type: 'rule', id: 'first' },
        { type: 'rule', id: 'second' },
        { type: 'group', id: nested.id },
      ],
    };

    expect(
      evaluateRuleGroup({ status: 'draft', score: 1, tags: ['urgent'] }, group, { fields })
    ).toBe(true);
  });

  it('requires every top-level group to match', () => {
    const groups = [
      createGroup([{ id: 'a', field: 'status', condition: 'is', value: 'published' }]),
      createGroup([{ id: 'b', field: 'tags', condition: 'contains', value: 'news' }]),
    ];

    expect(evaluateRuleGroups({ status: 'published', tags: ['news'] }, groups, { fields })).toBe(true);
    expect(evaluateRuleGroups({ status: 'published', tags: ['sports'] }, groups, { fields })).toBe(false);
  });

  it('blocks unsafe property paths and reads snake-case fields from camel-case data', () => {
    expect(
      getDefaultRuleFieldValue(
        { createdAt: '2026-07-30' },
        { id: 'created_at', name: 'Created', type: 'date' }
      )
    ).toBe('2026-07-30');
    expect(
      getDefaultRuleFieldValue({}, { id: '__proto__.polluted', name: 'Unsafe', type: 'text' })
    ).toBeUndefined();
  });

  it('treats incomplete rules and one-sided between as matching', () => {
    expect(
      evaluateRuleGroup(
        { title: 'x' },
        createGroup([{ id: 'r', field: 'title', condition: 'equals', value: '' }]),
        { fields }
      )
    ).toBe(true);
    expect(
      evaluateRuleGroup(
        { published_at: '2026-10-10' },
        createGroup([
          { id: 'r', field: 'published_at', condition: 'between', value: ['2026-10-01'] },
        ]),
        { fields }
      )
    ).toBe(true);
    expect(
      evaluateRuleGroup(
        { score: 5 },
        createGroup([{ id: 'r', field: 'score', condition: 'between', value: '3' }]),
        { fields }
      )
    ).toBe(true);
  });

  it('compares dates at day granularity and evaluates full between ranges', () => {
    expect(
      evaluateRuleGroup(
        { published_at: '2026-10-18T15:00:00Z' },
        createGroup([
          {
            id: 'r',
            field: 'published_at',
            condition: 'between',
            value: ['2026-10-01', '2026-10-18'],
          },
        ]),
        { fields }
      )
    ).toBe(true);
    expect(
      evaluateRuleGroup(
        { published_at: '2026-09-01T15:00:00Z' },
        createGroup([
          { id: 'r', field: 'published_at', condition: 'after', value: '2026-09-01' },
        ]),
        { fields }
      )
    ).toBe(false);
    expect(
      evaluateRuleGroup(
        { score: 5 },
        createGroup([{ id: 'r', field: 'score', condition: 'between', value: ['3', '9'] }]),
        { fields }
      )
    ).toBe(true);
  });

  it('fails unknown conditions and evaluates nested-only groups', () => {
    expect(
      evaluateRuleGroup(
        { title: 'x' },
        createGroup([{ id: 'r', field: 'title', condition: 'bogus', value: 'x' }]),
        { fields }
      )
    ).toBe(false);

    const nested = createGroup([
      { id: 'nested-rule', field: 'title', condition: 'equals', value: 'yes' },
    ]);
    nested.id = 'nested';
    const onlyNested: RuleGroup = {
      id: 'outer',
      rules: [],
      logic: [],
      groups: [nested],
      order: [{ type: 'group', id: nested.id }],
    };
    expect(evaluateRuleGroup({ title: 'yes' }, onlyNested, { fields })).toBe(true);
    expect(evaluateRuleGroup({ title: 'no' }, onlyNested, { fields })).toBe(false);
  });
});
