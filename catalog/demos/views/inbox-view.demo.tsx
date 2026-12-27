import { useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button, LiveTimestamp } from '@publikit/ui';
import { InboxList, InboxView, dateGroupId, type InboxViewLabels, type InboxViewProps } from '@publikit/views';
import { defineDemo } from '../../kit';
import { Choice, Stage } from './controls';
import { StatusBadge } from './article-items';
import { ARTICLES, articleCategory, articleDate, articleLocation, articleTitle, makeArticles, useDateFormatters, type Article } from './sample-data';

const GROUP_NAMES: Record<string, string> = {
  upcoming: 'Upcoming',
  today: 'Today',
  yesterday: 'Yesterday',
  'this-week': 'This week',
  'this-month': 'This month',
  older: 'Older',
  undated: 'No date',
  uncategorized: 'No category',
};

const LABELS: Partial<InboxViewLabels> = {
  group: (key) => GROUP_NAMES[key] ?? key,
  list: 'Articles',
  preview: 'Article preview',
  selectToPreview: 'Select an article to read it',
};

function Preview({ item }: { item: Article }) {
  const { formatAbsolute } = useDateFormatters();
  return (
    <article className="space-y-3">
      <StatusBadge status={item.status} />
      <h2 className="text-lg font-semibold">{item.title}</h2>
      <p className="text-xs text-muted-foreground">
        {item.author} · {item.location} · {formatAbsolute(new Date(item.createdAt))}
      </p>
      <p>{item.summary}</p>
      <p className="text-muted-foreground">
        {item.words > 0 ? `${item.words.toLocaleString('en')} words.` : 'Audio only.'} Filed by {item.source?.name}.
      </p>
    </article>
  );
}

const GROUPINGS = ['date', 'category', 'none'] as const;

function Inbox({ items, initialId = null, ...rest }: { items: Article[]; initialId?: string | null } & Partial<InboxViewProps<Article>>) {
  const formatters = useDateFormatters();
  const [selectedId, setSelectedId] = useState<string | null>(initialId);
  return (
    <InboxView<Article>
      items={items}
      selectedItemId={selectedId}
      onItemSelect={(item) => setSelectedId(item.id)}
      getItemLabel={articleTitle}
      renderItem={(item) => (
        <>
          <div className="truncate font-medium">{item.title}</div>
          <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
            <LiveTimestamp date={item.createdAt} {...formatters} />
            {articleLocation(item)}
          </div>
        </>
      )}
      renderPreview={(item) => <Preview item={item} />}
      labels={LABELS}
      {...rest}
    />
  );
}

function Grouped() {
  const [groupedBy, setGroupedBy] = useState<(typeof GROUPINGS)[number]>('date');
  return (
    <Stage controls={<Choice label="Grouped by" value={groupedBy} options={GROUPINGS} onChange={setGroupedBy} />}>
      <Inbox
        items={ARTICLES}
        initialId="article-1"
        groupBy={
          groupedBy === 'none'
            ? undefined
            : groupedBy === 'category'
              ? (item) => articleCategory(item) || 'uncategorized'
              : (item) => dateGroupId(articleDate(item))
        }
      />
    </Stage>
  );
}

function NothingSelected() {
  return (
    <Stage>
      <Inbox items={ARTICLES.slice(0, 5)} />
    </Stage>
  );
}

function WithSyncSlot() {
  return (
    <Stage>
      <Inbox
        items={ARTICLES.slice(0, 5)}
        initialId="article-2"
        syncSlot={
          <Button size="sm" variant="secondary" className="w-full">
            <RefreshCw />3 new articles
          </Button>
        }
        infiniteScroll={{ enabled: true, hasNextPage: true, isFetchingNextPage: true, onLoadMore: () => undefined }}
      />
    </Stage>
  );
}

function DefaultLabels() {
  return (
    <Stage>
      <Inbox items={ARTICLES.slice(0, 6)} groupBy={(item) => dateGroupId(articleDate(item))} labels={undefined} />
    </Stage>
  );
}

function SelectRows() {
  const [checked, setChecked] = useState<string[]>([]);
  const [saved, setSaved] = useState<string[]>([]);
  return (
    <Stage controls={<output>{checked.length} selected</output>}>
      <InboxList
        items={ARTICLES}
        selection={{ selectedIds: checked, onSelectionChange: setChecked }}
        getItemLabel={articleTitle}
        renderItem={(item) => <span>{item.title}</span>}
        renderActions={(item) => (
          <Button variant="outline" size="sm" aria-pressed={saved.includes(item.id)}
            onClick={() => setSaved((ids) => ids.includes(item.id) ? ids.filter((id) => id !== item.id) : [...ids, item.id])}>
            {saved.includes(item.id) ? 'Saved' : 'Save'}
          </Button>
        )}
      />
    </Stage>
  );
}

function Loading() {
  return (
    <Stage>
      <Inbox items={[]} loading />
    </Stage>
  );
}

function Empty() {
  return (
    <Stage>
      <Inbox items={[]} emptyMessage="The inbox is clear" />
    </Stage>
  );
}

function ManyItems() {
  const items = useMemo(() => makeArticles(300), []);
  return (
    <Stage>
      <Inbox items={items} initialId="generated-1" groupBy={(item) => dateGroupId(articleDate(item))} />
    </Stage>
  );
}

export default defineDemo({
  entry: '@publikit/views',
  title: 'Inbox View',
  description:
    'A resizable two-pane layout: a grouped list on one side, the preview of the selected item on the other. The host supplies the row content, actions and preview.',
  covers: ['InboxView', 'InboxList'],
  stories: [
    { name: 'Grouped', description: 'Group by date bucket, by category or not at all; group names come from `labels.group`.', height: 600, render: Grouped },
    { name: 'Nothing selected', height: 420, render: NothingSelected },
    { name: 'Sync slot and loading more', description: '`syncSlot` above the list and the next page being fetched below it.', height: 520, render: WithSyncSlot },
    { name: 'Default labels', description: 'Date group headers use the default labels.', height: 420, render: DefaultLabels },
    { name: 'Loading', height: 420, render: Loading },
    { name: 'Empty', height: 420, render: Empty },
    { name: 'List with independent actions', height: 420, render: SelectRows },
    { name: 'Three hundred items', height: 600, render: ManyItems },
  ],
});
