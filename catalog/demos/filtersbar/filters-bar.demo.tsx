import { useMemo, useState } from 'react';
import { CircleCheck, CircleDashed, CircleDot, Flag, Globe, Newspaper, Tv, User } from 'lucide-react';
import {
  FiltersBar,
  appFieldsToRuleBuilderFields,
  filterItemsByCustomFilters,
  type AppFieldDefinition,
  type CustomFilter,
  type DefaultFilterConfig,
  type FilterBarLayout,
  type FilterState,
  type FiltersBarLabelsInput,
} from '@publikit/filtersbar';
import { defineDemo, usePreviewEnv } from '../../kit';

const FIELDS: AppFieldDefinition[] = [
  { id: 'title', name: 'Title', type: 'text', allowedFilterTypes: ['search'] },
  { id: 'publishedAt', name: 'Published', type: 'date', allowedFilterTypes: ['dateRange', 'dateSingle'] },
  { id: 'deadline', name: 'Deadline', type: 'date', allowedFilterTypes: ['dateSingle', 'dateRange'] },
  {
    id: 'status',
    name: 'Status',
    type: 'select',
    allowedFilterTypes: ['pill', 'select', 'multiSelect'],
    options: [
      { value: 'all', label: 'All' },
      { value: 'draft', label: 'Draft', badge: 12 },
      { value: 'in_review', label: 'In review', badge: 4 },
      { value: 'scheduled', label: 'Scheduled' },
      { value: 'published', label: 'Published', badge: 128 },
    ],
    metadata: {
      icon: CircleDot,
      optionIcons: { draft: CircleDashed, in_review: CircleDot, scheduled: Flag, published: CircleCheck },
    },
  },
  {
    id: 'channel',
    name: 'Channel',
    type: 'select',
    allowedFilterTypes: ['select', 'pill'],
    options: [
      { value: 'web', label: 'Web', icon: Globe },
      { value: 'print', label: 'Print', icon: Newspaper },
      { value: 'broadcast', label: 'Broadcast', icon: Tv },
    ],
  },
  {
    id: 'desk',
    name: 'Desk',
    type: 'multiSelect',
    allowedFilterTypes: ['multiSelect', 'pill'],
    // Plain strings: the bar builds the labels ("foreign_affairs" → "Foreign affairs").
    options: ['politics', 'business', 'culture', 'science', 'sport', 'foreign_affairs'],
  },
  {
    id: 'assignee',
    name: 'Assignee',
    type: 'multiSelect',
    allowedFilterTypes: ['multiSelect'],
    options: [
      { value: 'unassigned', label: 'Unassigned' },
      { value: 'amara', label: 'Amara Okafor' },
      { value: 'jonas', label: 'Jonas Lindqvist' },
      { value: 'mei', label: 'Mei Tanaka' },
    ],
    metadata: { icon: User },
  },
  {
    id: 'priority',
    name: 'Priority',
    type: 'select',
    allowedFilterTypes: ['multiSelect'],
    options: ['urgent', 'high', 'normal', 'low'],
    metadata: {
      icon: Flag,
      optionColors: { urgent: 'bg-red-500', high: 'bg-amber-500', normal: 'bg-sky-500', low: 'bg-slate-400' },
    },
  },
  { id: 'keywords', name: 'Keywords', type: 'tags', allowedFilterTypes: ['chips'] },
  { id: 'rating', name: 'Rating', type: 'number', allowedFilterTypes: ['rating'] },
  {
    id: 'section',
    name: 'Section',
    type: 'select',
    allowedFilterTypes: ['cascadeSelect', 'treeSelect'],
    options: [
      {
        value: 'news',
        label: 'News',
        children: [
          { value: 'news-local', label: 'Local' },
          { value: 'news-national', label: 'National' },
          { value: 'news-world', label: 'World', children: [{ value: 'news-world-europe', label: 'Europe' }, { value: 'news-world-asia', label: 'Asia' }] },
        ],
      },
      {
        value: 'culture',
        label: 'Culture',
        children: [
          { value: 'culture-film', label: 'Film' },
          { value: 'culture-books', label: 'Books' },
        ],
      },
      { value: 'opinion', label: 'Opinion' },
    ],
  },
  {
    id: 'region',
    name: 'Region',
    type: 'multiSelect',
    allowedFilterTypes: ['treeSelect'],
    options: [
      {
        value: 'europe',
        label: 'Europe',
        children: [
          { value: 'europe-north', label: 'Northern Europe' },
          { value: 'europe-south', label: 'Southern Europe' },
        ],
      },
      {
        value: 'asia',
        label: 'Asia',
        children: [
          { value: 'asia-east', label: 'East Asia' },
          { value: 'asia-south', label: 'South Asia' },
        ],
      },
    ],
  },
];

/** Dates and nested values, readable. */
function stateReplacer(_key: string, value: unknown): unknown {
  return value === undefined ? null : value;
}

function StateReadout({ filters }: { filters: FilterState | null }) {
  return (
    <pre dir="ltr" className="mt-3 max-h-48 overflow-auto rounded-md border bg-muted/30 p-3 text-start text-xs text-muted-foreground">
      {filters ? JSON.stringify(filters, stateReplacer, 2) : 'onFiltersChange has not fired yet'}
    </pre>
  );
}

interface BarProps {
  defaultFilters: DefaultFilterConfig[];
  fields?: AppFieldDefinition[];
  initialFilters?: Partial<FilterState>;
  labels?: FiltersBarLabelsInput;
  dateGranularity?: 'day' | 'month' | 'year';
}

/** A bar with the toolbar locale and a readout of what `onFiltersChange` reported. */
function Bar({ defaultFilters, fields = FIELDS, initialFilters, labels, dateGranularity }: BarProps) {
  const { dateLocale } = usePreviewEnv();
  const [filters, setFilters] = useState<FilterState | null>(null);
  const config = useMemo(
    () => ({ fields, defaultFilters, initialFilters, dateGranularity, onFiltersChange: setFilters }),
    [fields, defaultFilters, initialFilters, dateGranularity],
  );
  return (
    <div>
      <FiltersBar config={config} locale={dateLocale} labels={labels} />
      <StateReadout filters={filters} />
    </div>
  );
}

const TYPICAL: DefaultFilterConfig[] = [
  { fieldId: 'title', filterType: 'search', placeholder: 'Search titles', order: 0 },
  { fieldId: 'status', filterType: 'pill', multiSelect: false, order: 1 },
  { fieldId: 'publishedAt', filterType: 'dateRange', placeholder: 'Published', order: 2 },
];

function Typical() {
  return <Bar defaultFilters={TYPICAL} />;
}

const PILLS: DefaultFilterConfig[] = [
  { fieldId: 'status', filterType: 'pill', multiSelect: false, order: 0 },
  { fieldId: 'desk', filterType: 'pill', order: 1, visibleOptions: ['politics', 'business', 'culture'] },
  { fieldId: 'channel', filterType: 'pill', order: 2 },
];

function Pills() {
  return <Bar defaultFilters={PILLS} />;
}

const DATES: DefaultFilterConfig[] = [
  { fieldId: 'publishedAt', filterType: 'dateRange', placeholder: 'Published', order: 0 },
  { fieldId: 'deadline', filterType: 'dateSingle', placeholder: 'Deadline', showNavigation: false, order: 1 },
  { fieldId: 'status', filterType: 'pill', multiSelect: false, showAllOption: false, order: 2 },
];

function Dates() {
  return <Bar defaultFilters={DATES} />;
}

const MONTHS: DefaultFilterConfig[] = [
  { fieldId: 'deadline', filterType: 'dateSingle', placeholder: 'Month', granularity: 'month', order: 0 },
  { fieldId: 'channel', filterType: 'pill', order: 1 },
];

function MonthGranularity() {
  return <Bar defaultFilters={MONTHS} />;
}

function GranularityOverride() {
  return <Bar defaultFilters={DATES} dateGranularity="year" />;
}

const SELECTS: DefaultFilterConfig[] = [
  { fieldId: 'channel', filterType: 'select', order: 0 },
  { fieldId: 'desk', filterType: 'multiSelect', display: 'badges', order: 1 },
  { fieldId: 'status', filterType: 'multiSelect', order: 2 },
  { fieldId: 'assignee', filterType: 'multiSelect', order: 3 },
  { fieldId: 'priority', filterType: 'multiSelect', label: 'Priority', order: 4 },
];

function Selects() {
  return <Bar defaultFilters={SELECTS} />;
}

const INPUTS: DefaultFilterConfig[] = [
  { fieldId: 'keywords', filterType: 'chips', placeholder: 'Add a keyword', order: 0 },
  { fieldId: 'desk', filterType: 'multiSelect', order: 1 },
  { fieldId: 'rating', filterType: 'rating', order: 2 },
];

function ChipsMultiSelectRating() {
  return <Bar defaultFilters={INPUTS} />;
}

const NESTED: DefaultFilterConfig[] = [
  { fieldId: 'section', filterType: 'cascadeSelect', order: 0 },
  { fieldId: 'region', filterType: 'treeSelect', order: 1 },
  { fieldId: 'status', filterType: 'pill', multiSelect: false, order: 2 },
];

function CascadeAndTree() {
  return <Bar defaultFilters={NESTED} />;
}

const EVERYTHING: DefaultFilterConfig[] = [
  { fieldId: 'title', filterType: 'search', order: 0 },
  { fieldId: 'publishedAt', filterType: 'dateRange', placeholder: 'Published', order: 1 },
  { fieldId: 'deadline', filterType: 'dateSingle', placeholder: 'Deadline', order: 2 },
  { fieldId: 'status', filterType: 'pill', multiSelect: false, order: 3 },
  { fieldId: 'channel', filterType: 'select', order: 4 },
  { fieldId: 'desk', filterType: 'multiSelect', order: 5 },
  { fieldId: 'assignee', filterType: 'multiSelect', order: 6 },
  { fieldId: 'keywords', filterType: 'chips', order: 7 },
  { fieldId: 'priority', filterType: 'multiSelect', order: 8 },
  { fieldId: 'rating', filterType: 'rating', order: 9 },
  { fieldId: 'section', filterType: 'cascadeSelect', order: 10 },
  { fieldId: 'region', filterType: 'treeSelect', order: 11 },
];

function EveryType() {
  return <Bar defaultFilters={EVERYTHING} />;
}

const INITIAL: Partial<FilterState> = {
  title: 'budget',
  status: 'in_review',
  desk: ['politics', 'business'],
  keywords: ['election', 'parliament'],
  rating: 4,
};

const PRESET: DefaultFilterConfig[] = [
  { fieldId: 'title', filterType: 'search', order: 0 },
  { fieldId: 'status', filterType: 'pill', multiSelect: false, order: 1 },
  { fieldId: 'desk', filterType: 'multiSelect', order: 2 },
  { fieldId: 'keywords', filterType: 'chips', order: 3 },
  { fieldId: 'rating', filterType: 'rating', order: 4 },
];

function InitialValues() {
  return <Bar defaultFilters={PRESET} initialFilters={INITIAL} />;
}

const NO_OPTION_FIELDS: AppFieldDefinition[] = [
  { id: 'title', name: 'Title', type: 'text', allowedFilterTypes: ['search'] },
  { id: 'publishedAt', name: 'Published', type: 'date', allowedFilterTypes: ['dateRange'] },
];

const NO_OPTION_FILTERS: DefaultFilterConfig[] = [
  { fieldId: 'title', filterType: 'search', order: 0 },
  { fieldId: 'publishedAt', filterType: 'dateRange', placeholder: 'Published', order: 1 },
];

function SearchAndDateOnly() {
  return <Bar fields={NO_OPTION_FIELDS} defaultFilters={NO_OPTION_FILTERS} />;
}

function NotConfigured() {
  return <FiltersBar />;
}

const TURKISH: FiltersBarLabelsInput = {
  bar: {
    addFilter: 'Filtre ekle',
    filters: 'Filtreler',
    editFilterBar: 'Filtre çubuğunu düzenle',
    doneEditing: 'Bitti',
    clear: 'Temizle',
    editFilter: 'Filtreyi düzenle: {label}',
    removeFilter: 'Filtreyi kaldır: {label}',
  },
  inputs: {
    search: 'Ara…',
    select: 'Seçin…',
    selectItems: 'Öğe seçin…',
    noMatches: 'Sonuç yok',
    typeAndPressEnter: 'Yazıp Enter’a basın',
    previous: 'Önceki dönem',
    next: 'Sonraki dönem',
    selectedCount: '{count} seçili',
  },
  customDrawer: { title: 'Özel filtreler', applyFilter: '{name} filtresini uygula', close: 'Kapat' },
};

function TranslatedLabels() {
  return <Bar defaultFilters={PRESET} labels={TURKISH} initialFilters={INITIAL} />;
}

interface Story {
  id: string;
  title: string;
  status: string;
  desk: string;
  wordCount: number;
}

const STORIES: Story[] = [
  { id: '1', title: 'Budget vote delayed until spring', status: 'published', desk: 'politics', wordCount: 1250 },
  { id: '2', title: 'Harbour tunnel opens two years late', status: 'published', desk: 'business', wordCount: 640 },
  { id: '3', title: 'Five films to watch this month', status: 'draft', desk: 'culture', wordCount: 480 },
  { id: '4', title: 'Budget airlines cut winter routes', status: 'in_review', desk: 'business', wordCount: 910 },
  { id: '5', title: 'Why the river turned green', status: 'published', desk: 'science', wordCount: 1530 },
  { id: '6', title: 'Cup final preview', status: 'scheduled', desk: 'sport', wordCount: 720 },
];

const LIST_FIELDS: AppFieldDefinition[] = [
  { id: 'title', name: 'Title', type: 'text', allowedFilterTypes: ['search'] },
  { id: 'status', name: 'Status', type: 'select', allowedFilterTypes: ['pill'], options: ['draft', 'in_review', 'scheduled', 'published'] },
  { id: 'desk', name: 'Desk', type: 'select', allowedFilterTypes: ['multiSelect'], options: ['politics', 'business', 'culture', 'science', 'sport'] },
  { id: 'wordCount', name: 'Word count', type: 'number', allowedFilterTypes: [] },
];

const LIST_FILTERS: DefaultFilterConfig[] = [
  { fieldId: 'title', filterType: 'search', order: 0 },
  { fieldId: 'status', filterType: 'pill', order: 1 },
  { fieldId: 'desk', filterType: 'multiSelect', order: 2 },
];

function asStrings(value: unknown): string[] {
  if (typeof value === 'string') return value ? [value] : [];
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : [];
}

const SAVED_FILTERS: CustomFilter[] = [
  {
    id: 'long-reads',
    name: 'Long reads',
    color: 'purple',
    groups: [{ id: 'g1', rules: [{ id: 'r1', field: 'wordCount', condition: 'greater_than', value: '1000' }], logic: [] }],
  },
  {
    id: 'business',
    name: 'Business desk',
    color: 'orange',
    groups: [{ id: 'g2', rules: [{ id: 'r2', field: 'desk', condition: 'is', value: 'business' }], logic: [] }],
  },
];

const LIST_INITIAL: Partial<FilterState> = {
  customFilters: SAVED_FILTERS,
  activeCustomFilterIds: ['long-reads'],
};

function FilteringAList() {
  const { dateLocale } = usePreviewEnv();
  const [filters, setFilters] = useState<FilterState>(LIST_INITIAL);
  const [pinned, setPinned] = useState<string[]>([]);
  const config = useMemo(
    () => ({ fields: LIST_FIELDS, defaultFilters: LIST_FILTERS, initialFilters: LIST_INITIAL, onFiltersChange: setFilters }),
    [],
  );

  const search = typeof filters.search === 'string' ? filters.search : asStrings(filters.title)[0] ?? '';
  const statuses = asStrings(filters.status);
  const desks = asStrings(filters.desk);
  const byControls = STORIES.filter(
    (story) =>
      story.title.toLowerCase().includes(search.toLowerCase()) &&
      (statuses.length === 0 || statuses.includes(story.status)) &&
      (desks.length === 0 || desks.includes(story.desk)),
  );
  const visible = filterItemsByCustomFilters(byControls, filters, {
    fields: appFieldsToRuleBuilderFields(LIST_FIELDS),
  });

  const togglePin = (filter: CustomFilter) =>
    setPinned((current) => (current.includes(filter.id) ? current.filter((id) => id !== filter.id) : [...current, filter.id]));

  return (
    <div>
      <FiltersBar config={config} locale={dateLocale} pinnedFilterIds={pinned} onTogglePin={togglePin} />
      <output className="mt-3 block text-sm">{visible.length} of {STORIES.length} stories</output>
      <ul className="mt-2 divide-y rounded-md border text-sm" aria-label="Stories">
        {visible.map((story) => (
          <li key={story.id} className="flex items-center justify-between gap-3 px-3 py-2">
            <span>{story.title}</span>
            <span className="shrink-0 text-xs text-muted-foreground">
              {story.desk} · {story.status} · {story.wordCount} words
            </span>
          </li>
        ))}
        {visible.length === 0 && <li className="px-3 py-6 text-center text-muted-foreground">No story matches</li>}
      </ul>
    </div>
  );
}

function SavedLayout() {
  const { dateLocale } = usePreviewEnv();
  const [layout, setLayout] = useState<FilterBarLayout>([
    { fieldId: 'channel', filterType: 'select', order: 0 },
    { fieldId: 'title', filterType: 'search', label: 'Headline', order: 1 },
  ]);
  const [session, setSession] = useState(0);
  // The bar reads `initialLayout` on mount; remounting shows a stored layout coming back.
  const [initialLayout, setInitialLayout] = useState(layout);
  const config = useMemo(
    () => ({ fields: FIELDS, defaultFilters: TYPICAL, initialLayout, onLayoutChange: setLayout }),
    [initialLayout],
  );
  return (
    <div>
      <FiltersBar key={session} config={config} locale={dateLocale} />
      <button
        type="button"
        className="mt-3 rounded-md border px-2 py-1 text-xs"
        onClick={() => {
          setInitialLayout(layout);
          setSession((n) => n + 1);
        }}
      >
        Reload with the stored layout
      </button>
      <pre dir="ltr" className="mt-3 max-h-48 overflow-auto rounded-md border bg-muted/30 p-3 text-start text-xs text-muted-foreground">
        {JSON.stringify(layout, null, 2)}
      </pre>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/filtersbar',
  title: 'Filters Bar',
  description:
    'A row of filter controls built from field definitions, with a drawer for named rule filters. The pencil (always shown on touch, on hover with a mouse) enters edit mode, which adds, edits, removes and reorders items until Done. Each story prints what `onFiltersChange` reported.',
  covers: ['FiltersBar'],
  stories: [
    { name: 'Search, pill and date range', description: 'The usual trio: `search`, a single-select `pill` and a `dateRange`.', render: Typical },
    {
      name: 'Pills',
      description: 'Single select with badges, multi select limited by `visibleOptions`, and options with icons.',
      render: Pills,
    },
    {
      name: 'Dates',
      description: '`dateRange` with period navigation, `dateSingle` with `showNavigation: false`, and a pill without its “All” option.',
      render: Dates,
    },
    { name: 'Month granularity', description: 'A date item with `granularity: "month"`.', render: MonthGranularity },
    { name: 'Granularity override', description: '`config.dateGranularity="year"` overrides every date item.', render: GranularityOverride },
    {
      name: 'Select and multi-select',
      description: 'A `select`, and `multiSelect` filters (desk shows its selection as badges, the rest as a count) with the field icon on the trigger and option icons, a plain list, or colour dots from field metadata.',
      render: Selects,
    },
    { name: 'Chips, multi select and rating', render: ChipsMultiSelectRating },
    { name: 'Cascade and tree select', description: 'Nested options: `cascadeSelect` picks one leaf, `treeSelect` picks several nodes.', render: CascadeAndTree },
    { name: 'Every filter type', description: 'All ten item types in one bar; the row scrolls sideways when it does not fit.', render: EveryType },
    { name: 'Initial values', description: '`config.initialFilters` preselects values, so Clear shows from the start.', render: InitialValues },
    {
      name: 'Search and date only',
      description: 'A configuration whose fields have no `options`.',
      render: SearchAndDateOnly,
    },
    { name: 'Not configured', description: 'No `config`.', render: NotConfigured },
    { name: 'Translated labels', description: 'A partial `labels` object (Turkish); the rest falls back to English.', render: TranslatedLabels },
    {
      name: 'Filtering a list',
      description:
        'A host applying the reported state. Two saved filters: “Long reads” is applied (a chip in the bar), “Business desk” is not; switch them in the Filters drawer, where pins (`onTogglePin`) live too. Clear keeps both.',
      render: FilteringAList,
    },
    {
      name: 'Saved layout',
      description:
        '`config.initialLayout` replaces `defaultFilters`, and `onLayoutChange` reports every edit-mode change (printed below). Reload to see a stored layout restored.',
      render: SavedLayout,
    },
  ],
});
