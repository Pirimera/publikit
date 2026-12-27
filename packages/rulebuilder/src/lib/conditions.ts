import type { ConditionsByFieldType } from '../types';

/**
 * Default condition ids per field type (underscore form).
 * Hosts may pass a subset; `normalizeRuleCondition` still accepts spaced aliases.
 */
export const DEFAULT_CONDITIONS_BY_TYPE: ConditionsByFieldType = {
  text: [
    'is',
    'is_not',
    'contains',
    'does_not_contain',
    'starts_with',
    'ends_with',
    'is_empty',
    'is_not_empty',
  ],
  number: [
    'equals',
    'not_equals',
    'greater_than',
    'less_than',
    'greater_than_or_equal',
    'less_than_or_equal',
    'between',
    'is_empty',
    'is_not_empty',
  ],
  date: ['equals', 'not_equals', 'before', 'after', 'between', 'is_empty', 'is_not_empty'],
  select: ['is', 'is_not', 'is_one_of', 'is_not_one_of', 'is_empty', 'is_not_empty'],
  multiSelect: [
    'is_one_of',
    'is_not_one_of',
    'includes_all',
    'includes_any',
    'is_empty',
    'is_not_empty',
  ],
  boolean: ['is', 'is_not'],
  tags: [
    'contains',
    'does_not_contain',
    'contains_all',
    'contains_any',
    'is_empty',
    'is_not_empty',
  ],
};
