import { getGroupChildren } from './helpers';
import type { Field, Rule, RuleBuilderFieldType, RuleGroup } from '../types';

export type CanonicalRuleCondition =
  | 'equals'
  | 'not_equals'
  | 'contains'
  | 'not_contains'
  | 'starts_with'
  | 'ends_with'
  | 'greater_than'
  | 'less_than'
  | 'greater_than_or_equal'
  | 'less_than_or_equal'
  | 'before'
  | 'after'
  | 'between'
  | 'in'
  | 'not_in'
  | 'includes_all'
  | 'includes_any'
  | 'is_empty'
  | 'is_not_empty';

export type RuleFieldAccessor<T> = (item: T, field: Field) => unknown;

export type RuleValueShape = 'none' | 'range' | 'single';

export interface RuleEvaluationOptions<T> {
  /** Field metadata by id; rules on unknown fields are treated as `text`. */
  fields?: readonly Field[];
  /** Reads a field value from an item. Defaults to {@link getDefaultRuleFieldValue}. */
  getFieldValue?: RuleFieldAccessor<T>;
  /**
   * When true, incomplete rules fail instead of passing.
   * Default `false` matches `ops.evaluate_approval_rule` (draft-friendly).
   */
  strict?: boolean;
}

const hasOwn = (record: Record<string, unknown>, key: string): boolean =>
  Object.prototype.hasOwnProperty.call(record, key);

const BLOCKED_PATH_PARTS = new Set(['__proto__', 'prototype', 'constructor']);

const normalizeConditionKey = (condition: string): string =>
  condition.trim().toLowerCase().replace(/[\s-]+/g, '_');

export const normalizeRuleCondition = (condition: string): CanonicalRuleCondition | null => {
  switch (normalizeConditionKey(condition)) {
    case 'is':
    case 'equals':
    case 'equal':
    case 'eq':
      return 'equals';
    case 'is_not':
    case 'not_equals':
    case 'not_equal':
    case 'neq':
      return 'not_equals';
    case 'contains':
      return 'contains';
    case 'does_not_contain':
    case 'not_contains':
      return 'not_contains';
    case 'starts_with':
      return 'starts_with';
    case 'ends_with':
      return 'ends_with';
    case 'greater_than':
    case 'gt':
      return 'greater_than';
    case 'less_than':
    case 'lt':
      return 'less_than';
    case 'greater_than_or_equal':
    case 'gte':
      return 'greater_than_or_equal';
    case 'less_than_or_equal':
    case 'lte':
      return 'less_than_or_equal';
    case 'before':
      return 'before';
    case 'after':
      return 'after';
    case 'between':
      return 'between';
    case 'is_one_of':
    case 'in':
      return 'in';
    case 'is_not_one_of':
    case 'not_in':
    case 'excludes':
      return 'not_in';
    case 'includes_all':
    case 'contains_all':
      return 'includes_all';
    case 'includes_any':
    case 'contains_any':
      return 'includes_any';
    case 'is_empty':
    case 'is_blank':
    case 'empty':
      return 'is_empty';
    case 'is_not_empty':
    case 'is_not_blank':
    case 'not_empty':
      return 'is_not_empty';
    default:
      return null;
  }
};

const toCamelCase = (value: string): string =>
  value.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());

const readOwnPath = (item: unknown, path: string): unknown => {
  const parts = path.split('.');
  if (parts.some((part) => !part || BLOCKED_PATH_PARTS.has(part))) return undefined;

  let current: unknown = item;
  for (const part of parts) {
    if (typeof current !== 'object' || current === null) return undefined;
    const record = current as Record<string, unknown>;
    const key = hasOwn(record, part)
      ? part
      : hasOwn(record, toCamelCase(part))
        ? toCamelCase(part)
        : null;
    if (!key) return undefined;
    current = record[key];
  }
  return current;
};

/** Same priority as `ops.unwrap_rule_value`: value → id → code. */
const unwrapDomainValue = (value: unknown): unknown => {
  if (value instanceof Date || Array.isArray(value) || value === null) return value;
  if (typeof value !== 'object') return value;

  const record = value as Record<string, unknown>;
  for (const key of ['value', 'id', 'code']) {
    if (hasOwn(record, key)) return record[key];
  }
  return value;
};

/**
 * Read `field.id` as an own-property path (snake_case falls back to camelCase)
 * and unwrap `{ value | id | code }` domain objects.
 */
export const getDefaultRuleFieldValue = <T>(item: T, field: Field): unknown =>
  unwrapDomainValue(readOwnPath(item, field.id));

const normalizeText = (value: unknown): string => {
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value.toISOString() : '';
  if (Array.isArray(value)) return value.map(normalizeText).join(' ');
  if (value && typeof value === 'object') {
    return Object.values(value as Record<string, unknown>).map(normalizeText).join(' ');
  }
  return String(value ?? '');
};

const normalizeComparableText = (value: unknown): string =>
  normalizeText(value).trim().toLowerCase();

const normalizeArray = (value: unknown): unknown[] => {
  if (Array.isArray(value)) return value;
  if (value === undefined || value === null || value === '') return [];
  return [value];
};

const arraysIntersect = (left: unknown[], right: unknown[]): boolean => {
  const normalizedLeft = new Set(left.map((value) => normalizeComparableText(unwrapDomainValue(value))));
  return right.some((value) => normalizedLeft.has(normalizeComparableText(value)));
};

const arrayIncludesAll = (left: unknown[], right: unknown[]): boolean => {
  const normalizedLeft = new Set(left.map((value) => normalizeComparableText(unwrapDomainValue(value))));
  return right.every((value) => normalizedLeft.has(normalizeComparableText(value)));
};

const toFiniteNumber = (value: unknown): number | null => {
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return null;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

/** UTC calendar day. Reject invalid ISO days before Date can roll them into the next month. */
const toDateStartMs = (value: unknown): number | null => {
  if (typeof value === 'string') {
    const day = /^(\d{4}-\d{2}-\d{2})(?:$|[Tt ])/.exec(value)?.[1];
    if (!day) return null;
    const parsed = new Date(day);
    if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== day) return null;
    if (day === value) return parsed.getTime();
  } else if (typeof value !== 'number' && !(value instanceof Date)) {
    return null;
  }
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.setUTCHours(0, 0, 0, 0) : null;
};

const compareOrdered = (
  actual: unknown,
  expected: unknown,
  type: RuleBuilderFieldType | undefined
): [number, number] | null => {
  if (type === 'date') {
    const left = toDateStartMs(actual);
    const right = toDateStartMs(expected);
    return left === null || right === null ? null : [left, right];
  }

  const left = toFiniteNumber(actual);
  const right = toFiniteNumber(expected);
  return left === null || right === null ? null : [left, right];
};

export function isListCondition(condition: string): boolean {
  const normalized = normalizeRuleCondition(condition);
  return normalized === 'in' || normalized === 'not_in' ||
    normalized === 'includes_all' || normalized === 'includes_any';
}

/** True when the condition stores an inclusive `[from, to]` pair. */
export const isRangeCondition = (condition: string): boolean =>
  normalizeRuleCondition(condition) === 'between';

/** True when the condition needs no value editor (`is_empty` / `is_not_empty`). */
export const isValuelessCondition = (condition: string): boolean => {
  const normalized = normalizeRuleCondition(condition);
  return normalized === 'is_empty' || normalized === 'is_not_empty';
};

/** Value editor shape for a condition id (legacy aliases accepted). */
export const ruleValueShape = (condition: string): RuleValueShape => {
  if (isValuelessCondition(condition)) return 'none';
  if (isRangeCondition(condition)) return 'range';
  return 'single';
};

const hasBound = (value: unknown): boolean =>
  value !== undefined && value !== null && String(value).trim().length > 0;

const isEmptyActual = (actual: unknown): boolean => {
  if (actual === undefined || actual === null) return true;
  if (Array.isArray(actual)) {
    return actual.length === 0 || actual.every((value) => !hasBound(value));
  }
  if (typeof actual === 'string') return actual.trim().length === 0;
  if (typeof actual === 'number' || typeof actual === 'boolean') return false;
  if (actual instanceof Date) return Number.isNaN(actual.getTime());
  return false;
};

/** Incomplete rules (including a one-sided `between`) need a value unless valueless. */
export function hasRuleValue(value: Rule['value'], condition: CanonicalRuleCondition | null): boolean {
  if (condition === 'is_empty' || condition === 'is_not_empty') return true;
  if (condition === 'between') return Array.isArray(value) && hasBound(value[0]) && hasBound(value[1]);
  return Array.isArray(value) ? value.some(hasBound) : hasBound(value);
}

/** True when field, condition, and required value are all set. */
export const isRuleComplete = (rule: Rule): boolean => {
  const condition = normalizeRuleCondition(rule.condition);
  return Boolean(rule.field) && condition !== null && hasRuleValue(rule.value, condition);
};

/** True when the user has started filling the rule (not a blank seed row). */
export const isRuleStarted = (rule: Rule): boolean => {
  if (rule.field || rule.condition) return true;
  if (Array.isArray(rule.value)) return rule.value.some(hasBound);
  return hasBound(rule.value);
};

/** Highlight a started rule with missing data or an unrecognized condition. */
export const shouldHighlightIncompleteRule = (rule: Rule): boolean =>
  isRuleStarted(rule) && !isRuleComplete(rule);

/** Type-specific operations need the corresponding editor and comparison semantics. */
export function supportsCondition(type: RuleBuilderFieldType, condition: CanonicalRuleCondition): boolean {
  switch (condition) {
    case 'before':
    case 'after':
      return type === 'date';
    case 'between':
    case 'greater_than':
    case 'less_than':
    case 'greater_than_or_equal':
    case 'less_than_or_equal':
      return type === 'number' || type === 'date';
    case 'contains':
    case 'not_contains':
    case 'starts_with':
    case 'ends_with':
      return type === 'text' || type === 'tags' || type === 'multiSelect' || type === 'select';
    default:
      return true;
  }
}

const evaluateRule = <T>(
  item: T,
  rule: Rule,
  fieldsById: ReadonlyMap<string, Field>,
  getFieldValue: RuleFieldAccessor<T>,
  strict: boolean
): boolean => {
  const metadata = fieldsById.get(rule.field);
  const operator = metadata?.staticCondition ?? rule.condition;
  if (!operator) return !strict;
  const condition = normalizeRuleCondition(operator);
  if (!condition || (metadata && !supportsCondition(metadata.type, condition))) return false;
  if (!rule.field || !hasRuleValue(rule.value, condition)) return !strict;

  const field = metadata ?? { id: rule.field, name: rule.field, type: 'text' };
  const actual = getFieldValue(item, field);
  if (condition === 'is_empty') return isEmptyActual(actual);
  if (condition === 'is_not_empty') return !isEmptyActual(actual);

  const expectedValues = normalizeArray(rule.value);
  const expected = expectedValues[0];
  switch (condition) {
    case 'equals':
    case 'not_equals': {
      if (field.type === 'date' || field.type === 'number') {
        const pair = compareOrdered(actual, expected, field.type);
        return pair !== null && (condition === 'equals' ? pair[0] === pair[1] : pair[0] !== pair[1]);
      }
      const equal = normalizeComparableText(actual) === normalizeComparableText(expected);
      return condition === 'equals' ? equal : !equal;
    }
    case 'contains':
    case 'not_contains': {
      const contains = Array.isArray(actual)
        ? arraysIntersect(normalizeArray(actual), expectedValues)
        : normalizeComparableText(actual).includes(normalizeComparableText(expected));
      return condition === 'contains' ? contains : !contains;
    }
    case 'starts_with':
      return normalizeComparableText(actual).startsWith(normalizeComparableText(expected));
    case 'ends_with':
      return normalizeComparableText(actual).endsWith(normalizeComparableText(expected));
    case 'in':
    case 'includes_any':
      return arraysIntersect(normalizeArray(actual), expectedValues);
    case 'not_in':
      return !arraysIntersect(normalizeArray(actual), expectedValues);
    case 'includes_all':
      return arrayIncludesAll(normalizeArray(actual), expectedValues);
    case 'between': {
      const lower = compareOrdered(actual, expectedValues[0], field.type);
      const upper = compareOrdered(actual, expectedValues[1], field.type);
      return lower !== null && upper !== null && lower[0] >= lower[1] && upper[0] <= upper[1];
    }
    case 'greater_than':
    case 'after': {
      const pair = compareOrdered(actual, expected, field.type);
      return pair !== null && pair[0] > pair[1];
    }
    case 'less_than':
    case 'before': {
      const pair = compareOrdered(actual, expected, field.type);
      return pair !== null && pair[0] < pair[1];
    }
    case 'greater_than_or_equal': {
      const pair = compareOrdered(actual, expected, field.type);
      return pair !== null && pair[0] >= pair[1];
    }
    case 'less_than_or_equal': {
      const pair = compareOrdered(actual, expected, field.type);
      return pair !== null && pair[0] <= pair[1];
    }
    default: {
      const _exhaustive: never = condition;
      return _exhaustive;
    }
  }
};

function createGroupEvaluator<T>(item: T, options: RuleEvaluationOptions<T>) {
  const fieldsById = new Map((options.fields ?? []).map((field) => [field.id, field]));
  const getFieldValue = options.getFieldValue ?? getDefaultRuleFieldValue;
  const strict = options.strict === true;

  return function evaluate(group: RuleGroup): boolean {
    let result = true;
    for (const [index, child] of getGroupChildren(group).entries()) {
      // Only skip this operand. A later join can still change the accumulated result.
      const isOr = index > 0 && group.logic[index - 1] === 'OR';
      if ((isOr && result) || (!isOr && !result)) continue;
      result = child.type === 'rule'
        ? evaluateRule(item, child.rule, fieldsById, getFieldValue, strict)
        : evaluate(child.group);
    }
    return result;
  };
}

/** Evaluate one group from left to right. Empty groups pass, as do drafts unless strict. */
export const evaluateRuleGroup = <T>(
  item: T,
  group: RuleGroup,
  options: RuleEvaluationOptions<T> = {}
): boolean => createGroupEvaluator(item, options)(group);

/** Evaluate several top-level groups; all must match. */
export const evaluateRuleGroups = <T>(
  item: T,
  groups: readonly RuleGroup[],
  options: RuleEvaluationOptions<T> = {}
): boolean => groups.every(createGroupEvaluator(item, options));
