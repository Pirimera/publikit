import {
  DEFAULT_CONDITIONS_BY_TYPE,
  useRuleGroups,
  type ConditionsByFieldType,
  type Field,
  type RuleGroup,
} from '@publikit/rulebuilder';

export { useRuleGroups };

/** One field of every type the builder supports. */
export const FIELDS: Field[] = [
  { id: 'title', name: 'Title', type: 'text' },
  { id: 'wordCount', name: 'Word count', type: 'number' },
  { id: 'publishedAt', name: 'Published', type: 'date' },
  { id: 'status', name: 'Status', type: 'select', options: ['Draft', 'In review', 'Scheduled', 'Published'] },
  { id: 'desk', name: 'Desk', type: 'multiSelect', options: ['Politics', 'Business', 'Culture', 'Science', 'Sport', 'Opinion'] },
  { id: 'channels', name: 'Channels', type: 'multiSelect', multiSelectStyle: 'toggle', options: ['Web', 'Print', 'Newsletter', 'App'] },
  { id: 'featured', name: 'Featured', type: 'boolean' },
  { id: 'keywords', name: 'Keywords', type: 'tags' },
  { id: 'regions', name: 'Regions', type: 'tags', options: ['Europe', 'Asia', 'Africa', 'Americas', 'Oceania'] },
  { id: 'embargoed', name: 'Embargoed', type: 'boolean', staticCondition: 'is' },
];

export const CONDITIONS: ConditionsByFieldType = DEFAULT_CONDITIONS_BY_TYPE;

/** A rule for every field type, each with a value. */
export const EVERY_TYPE_GROUP: RuleGroup = {
  id: 'every-type',
  logic: ['AND', 'AND', 'OR', 'AND', 'AND', 'AND', 'AND', 'AND', 'AND', 'AND'],
  rules: [
    { id: 'r-text', field: 'title', condition: 'contains', value: 'election' },
    { id: 'r-number', field: 'wordCount', condition: 'greater_than', value: '800' },
    { id: 'r-date', field: 'publishedAt', condition: 'after', value: '2026-09-01' },
    { id: 'r-date-range', field: 'publishedAt', condition: 'between', value: ['2026-10-05', '2026-10-18'] },
    { id: 'r-select', field: 'status', condition: 'is', value: 'In review' },
    { id: 'r-multi', field: 'desk', condition: 'is_one_of', value: ['Politics', 'Business', 'Science'] },
    { id: 'r-toggle', field: 'channels', condition: 'includes_any', value: ['Web', 'Newsletter'] },
    { id: 'r-boolean', field: 'featured', condition: 'is', value: 'true' },
    { id: 'r-tags', field: 'keywords', condition: 'includes_any', value: ['budget', 'parliament'] },
    { id: 'r-tags-options', field: 'regions', condition: 'includes_all', value: ['Europe', 'Asia'] },
    { id: 'r-static', field: 'embargoed', condition: 'is', value: 'false' },
  ],
  groups: [],
};

/** Two levels of nesting, with rules after a nested group to show the shared child order. */
export const NESTED_GROUP: RuleGroup = {
  id: 'nested-root',
  logic: ['AND', 'OR'],
  rules: [
    { id: 'n-status', field: 'status', condition: 'is', value: 'Published' },
    { id: 'n-featured', field: 'featured', condition: 'is', value: 'true' },
  ],
  groups: [
    {
      id: 'nested-desks',
      logic: ['OR', 'AND'],
      rules: [
        { id: 'n-desk', field: 'desk', condition: 'is_one_of', value: ['Politics'] },
        { id: 'n-words', field: 'wordCount', condition: 'greater_than', value: '1200' },
      ],
      groups: [
        {
          id: 'nested-deep',
          logic: ['AND'],
          rules: [
            { id: 'n-title', field: 'title', condition: 'starts_with', value: 'Live:' },
            { id: 'n-date', field: 'publishedAt', condition: 'after', value: '2026-11-01' },
          ],
          groups: [],
        },
      ],
      order: [
        { type: 'rule', id: 'n-desk' },
        { type: 'rule', id: 'n-words' },
        { type: 'group', id: 'nested-deep' },
      ],
    },
  ],
  order: [
    { type: 'rule', id: 'n-status' },
    { type: 'group', id: 'nested-desks' },
    { type: 'rule', id: 'n-featured' },
  ],
};
