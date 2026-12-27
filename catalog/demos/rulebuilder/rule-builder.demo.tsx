import { CirclePlus, Minus } from 'lucide-react';
import {
  RuleBuilder,
  countGroupConditions,
  createNewGroup,
  evaluateRuleGroups,
  type RuleBuilderLabels,
} from '@publikit/rulebuilder';
import { defineDemo } from '../../kit';
import { CONDITIONS, EVERY_TYPE_GROUP, FIELDS, NESTED_GROUP, useRuleGroups } from './sample';

function Blank() {
  const state = useRuleGroups(() => [createNewGroup()]);
  return <RuleBuilder {...state} fields={FIELDS} conditionsByType={CONDITIONS} />;
}

function EveryFieldType() {
  const state = useRuleGroups([EVERY_TYPE_GROUP]);
  return <RuleBuilder {...state} fields={FIELDS} conditionsByType={CONDITIONS} />;
}

function NestedGroups() {
  const state = useRuleGroups([NESTED_GROUP]);
  return <RuleBuilder {...state} fields={FIELDS} conditionsByType={CONDITIONS} />;
}

function FlatOnly() {
  const state = useRuleGroups([
    {
      id: 'flat',
      logic: ['OR'],
      rules: [
        { id: 'f-1', field: 'status', condition: 'is', value: 'Draft' },
        { id: 'f-2', field: 'status', condition: 'is', value: 'In review' },
      ],
    },
  ]);
  return <RuleBuilder {...state} fields={FIELDS} conditionsByType={CONDITIONS} features={{ nestedGroups: false }} />;
}

function SeveralGroups() {
  const state = useRuleGroups([
    {
      id: 'top-a',
      logic: [],
      rules: [{ id: 'a-1', field: 'title', condition: 'contains', value: 'budget' }],
    },
    {
      id: 'top-b',
      logic: ['AND'],
      rules: [
        { id: 'b-1', field: 'wordCount', condition: 'less_than', value: '400' },
        { id: 'b-2', field: 'featured', condition: 'is', value: 'false' },
      ],
    },
  ]);
  return <RuleBuilder {...state} fields={FIELDS} conditionsByType={CONDITIONS} />;
}

function Disabled() {
  const state = useRuleGroups([EVERY_TYPE_GROUP]);
  return <RuleBuilder {...state} fields={FIELDS} conditionsByType={CONDITIONS} disabled />;
}

function EmptyStateStory() {
  const state = useRuleGroups([]);
  return <RuleBuilder {...state} fields={FIELDS} conditionsByType={CONDITIONS} />;
}

function IncompleteHighlight() {
  const state = useRuleGroups([
    {
      id: 'partial',
      logic: ['AND'],
      rules: [
        { id: 'p-1', field: 'wordCount', condition: 'equals', value: '' },
        { id: 'p-2', field: 'title', condition: 'is', value: '' },
        { id: 'p-3', field: 'keywords', condition: 'is_empty', value: '' },
      ],
    },
  ]);
  return <RuleBuilder {...state} fields={FIELDS} conditionsByType={CONDITIONS} />;
}

interface Article {
  title: string;
  wordCount: number;
  status: string;
  desk: string[];
  featured: boolean;
}

const ARTICLES: Article[] = [
  { title: 'Budget vote delayed until spring', wordCount: 1250, status: 'Published', desk: ['Politics'], featured: true },
  { title: 'Harbour tunnel opens two years late', wordCount: 640, status: 'Published', desk: ['Business'], featured: false },
  { title: 'Five films to watch this month', wordCount: 480, status: 'Draft', desk: ['Culture'], featured: false },
  { title: 'Budget airlines cut winter routes', wordCount: 910, status: 'In review', desk: ['Business'], featured: true },
  { title: 'Why the river turned green', wordCount: 1530, status: 'Published', desk: ['Science'], featured: true },
  { title: 'Cup final preview', wordCount: 720, status: 'Scheduled', desk: ['Sport'], featured: false },
];

const ARTICLE_FIELDS = FIELDS.filter((field) => Object.prototype.hasOwnProperty.call(ARTICLES[0], field.id));

function FilteringAList() {
  const state = useRuleGroups([
    {
      id: 'live',
      logic: ['AND'],
      rules: [
        { id: 'l-1', field: 'title', condition: 'contains', value: 'budget' },
        { id: 'l-2', field: 'wordCount', condition: 'greater_than', value: '900' },
      ],
    },
  ]);
  const matches = ARTICLES.filter((article) => evaluateRuleGroups(article, state.groups, { fields: ARTICLE_FIELDS }));
  const conditionCount = state.groups.reduce((total, group) => total + countGroupConditions(group), 0);

  return (
    <div className="space-y-4">
      <RuleBuilder {...state} fields={ARTICLE_FIELDS} conditionsByType={CONDITIONS} />
      <div className="rounded-lg border p-3 text-sm">
        <p className="mb-2 text-muted-foreground" aria-live="polite">
          {matches.length} of {ARTICLES.length} articles match {conditionCount} conditions
        </p>
        <ul className="space-y-1">
          {matches.map((article) => (
            <li key={article.title}>
              {article.title} <span className="text-muted-foreground">· {article.wordCount} words · {article.status}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

const TURKISH_LABELS: RuleBuilderLabels = {
  selectField: 'Alan seçin',
  condition: 'Koşul',
  selectValue: 'Değer seçin',
  value: 'Değer',
  group: 'Grup',
  conditions: 'koşul',
  groupSummary: '{group} · {count} {conditions}',
  incompleteRule: 'Bu kuralı tamamlayın veya kaldırın',
  logicAnd: 'VE',
  logicOr: 'VEYA',
  selectDate: 'Tarih seçin',
  selectDateRange: 'Tarih aralığı seçin',
  enterTag: 'Etiket yazın',
  removeTag: 'Etiketi kaldır',
  true: 'Evet',
  false: 'Hayır',
  enterValue: 'Değer girin',
  rangeFrom: 'Başlangıç',
  rangeTo: 'Bitiş',
  emptyMessage: 'Henüz kural yok',
  addGroup: 'Grup ekle',
  addRule: 'Kural ekle',
  addNestedGroup: 'İç grup ekle',
  removeNestedGroup: 'İç grubu kaldır',
  removeRule: 'Kuralı kaldır',
  removeRuleNamed: 'Kuralı kaldır: {name}',
  clearMultiSelect: 'Tümünü temizle',
  removeMultiSelectOption: 'Kaldır',
  noMultiSelectMatches: 'Sonuç yok',
};

function CustomLabels() {
  const state = useRuleGroups([NESTED_GROUP]);
  return <RuleBuilder {...state} fields={FIELDS} conditionsByType={CONDITIONS} labels={TURKISH_LABELS} />;
}

function CustomSlots() {
  const state = useRuleGroups([NESTED_GROUP]);
  return (
    <RuleBuilder
      {...state}
      fields={FIELDS}
      conditionsByType={CONDITIONS}
      slots={{ addRuleIcon: CirclePlus, deleteRuleIcon: Minus }}
      classNames={{
        root: '[--rb-gutter:5.5rem] [--rb-logic-offset:-5rem] [--rb-child-gap:0.75rem]',
        rule: 'rounded-none border-x-0 border-t-0 bg-transparent shadow-none',
        groupNested: 'rounded-md border-dashed',
      }}
    />
  );
}

export default defineDemo({
  entry: '@publikit/rulebuilder',
  title: 'Rule Builder',
  description:
    'Builds groups of field / condition / value rules joined by AND or OR, with nested groups. Controlled: the host keeps the groups and applies each change with the package helpers.',
  covers: ['RuleBuilder'],
  stories: [
    { name: 'Blank', description: 'A new group from `createNewGroup()`: one rule with no field chosen yet.', render: Blank },
    {
      name: 'Empty state',
      description: '`groups={[]}` shows EmptyState; `useRuleGroups` supplies `onAddGroup` to seed the first top-level group.',
      render: EmptyStateStory,
    },
    {
      name: 'Every field type',
      description:
        'text, number, date, date range (`between`), select, multiSelect (dropdown and `toggle`), boolean, free tags, tags with options, and a field with a `staticCondition` (no condition picker).',
      render: EveryFieldType,
    },
    {
      name: 'Incomplete highlight',
      description:
        'Started rules missing a value get a tinted row background and aria-invalid; `is_empty` needs no value so it stays clean.',
      render: IncompleteHighlight,
    },
    {
      name: 'Nested groups',
      description: 'Three levels. A rule added after a nested group stays after it; each child joins the previous one with its own operator.',
      render: NestedGroups,
    },
    { name: 'Without nested groups', description: '`features={{ nestedGroups: false }}` removes the nested-group button.', render: FlatOnly },
    { name: 'Several top-level groups', description: 'Each entry of `groups` is its own tree. All of them must match (`evaluateRuleGroups`), so the builder draws a fixed AND between them.', render: SeveralGroups },
    { name: 'Disabled', description: '`disabled`: the rules stay readable, every control is disabled.', render: Disabled },
    {
      name: 'Filtering a list',
      description: 'The same groups evaluated with `evaluateRuleGroups` against local rows.',
      render: FilteringAList,
    },
    { name: 'Translated labels', description: 'Every built-in string replaced through `labels` (Turkish). Condition and option names come from the host data.', render: CustomLabels },
    {
      name: 'Slots and class names',
      description: 'Icons through `slots`; connector geometry and surfaces through `classNames`.',
      render: CustomSlots,
    },
  ],
});
