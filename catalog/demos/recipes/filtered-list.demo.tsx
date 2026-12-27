import type { AgentHost } from '@publikit/ui/agent';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  FiltersBar,
  filterItemsByCustomFilters,
  appFieldsToRuleBuilderFields,
  type AppFieldDefinition,
  type DefaultFilterConfig,
  type FilterState,
} from '@publikit/filtersbar';
import { ListView } from '@publikit/views';
import { defineDemo, usePreviewEnv } from '../../kit';

interface Story {
  id: string;
  title: string;
  status: string;
  desk: string;
}

const STORIES: Story[] = [
  { id: '1', title: 'Budget vote delayed until spring', status: 'published', desk: 'politics' },
  { id: '2', title: 'Harbour tunnel opens two years late', status: 'published', desk: 'business' },
  { id: '3', title: 'Five films to watch this month', status: 'draft', desk: 'culture' },
  { id: '4', title: 'Budget airlines cut winter routes', status: 'in_review', desk: 'business' },
  { id: '5', title: 'Why the river turned green', status: 'published', desk: 'science' },
  { id: '6', title: 'Cup final preview', status: 'scheduled', desk: 'sport' },
];

const FIELDS: AppFieldDefinition[] = [
  { id: 'title', name: 'Title', type: 'text', allowedFilterTypes: ['search'] },
  {
    id: 'status',
    name: 'Status',
    type: 'select',
    allowedFilterTypes: ['pill'],
    options: ['draft', 'in_review', 'scheduled', 'published'],
  },
  {
    id: 'desk',
    name: 'Desk',
    type: 'select',
    allowedFilterTypes: ['multiSelect'],
    options: ['politics', 'business', 'culture', 'science', 'sport'],
  },
];

const FILTERS: DefaultFilterConfig[] = [
  { fieldId: 'title', filterType: 'search', order: 0 },
  { fieldId: 'status', filterType: 'pill', order: 1 },
  { fieldId: 'desk', filterType: 'multiSelect', order: 2 },
];

function asStrings(value: unknown): string[] {
  if (typeof value === 'string') {
    return value ? [value] : [];
  }
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : [];
}

function FilteredList({ agent }: { agent?: AgentHost } = {}) {
  const region = useRef<HTMLDivElement>(null);
  const { dateLocale } = usePreviewEnv();
  const [filters, setFilters] = useState<FilterState>({});
  const config = useMemo(() => ({ fields: FIELDS, defaultFilters: FILTERS, onFiltersChange: setFilters }), []);
  const search = typeof filters.search === 'string' ? filters.search : (asStrings(filters.title)[0] ?? '');
  const statuses = asStrings(filters.status);
  const desks = asStrings(filters.desk);
  const matched = STORIES.filter(
    (story) =>
      story.title.toLowerCase().includes(search.toLowerCase()) &&
      (statuses.length === 0 || statuses.includes(story.status)) &&
      (desks.length === 0 || desks.includes(story.desk)),
  );
  const visible = filterItemsByCustomFilters(matched, filters, { fields: appFieldsToRuleBuilderFields(FIELDS) });

  useLayoutEffect(() => agent?.register({
    id: 'desk.results',
    kind: 'list',
    label: 'Desk list',
    element: () => region.current,
    read: () => ({
      total: visible.length,
      page: 1,
      hasMore: false,
      items: visible.map(({ id, title }) => ({ id, label: title })),
    }),
  }), [agent, visible]);

  return (
    <div ref={region} role="region" aria-label="Desk list" className="flex h-full flex-col">
      <div className="shrink-0 border-b p-3">
        <FiltersBar config={config} locale={dateLocale} />
      </div>
      <ListView
        className="min-h-0 flex-1"
        items={visible}
        emptyMessage="No story matches"
        renderItem={(story) => (
          <div className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
            <span className="min-w-0 truncate">{story.title}</span>
            <span className="shrink-0 text-xs text-muted-foreground">
              {story.desk} · {story.status}
            </span>
          </div>
        )}
      />
    </div>
  );
}

export default defineDemo({
  kind: 'recipe',
  entry: '@publikit/filtersbar',
  title: 'Filtered list',
  description:
    'The bar reports filter state. The host narrows its own items, including saved rule filters, and hands the result to `ListView`. The bar does not own the list.',
  covers: ['FiltersBar'],
  imports: [
    {
      entry: '@publikit/filtersbar',
      names: ['FiltersBar', 'filterItemsByCustomFilters', 'appFieldsToRuleBuilderFields'],
    },
    { entry: '@publikit/views', names: ['ListView'] },
  ],
  stories: [
    {
      name: 'Desk list',
      description: 'Search, a status pill and a desk multi-select over six stories. Clear restores the full list.',
      render: FilteredList,
      height: 520,
    },
  ],
});
