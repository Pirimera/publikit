import { useMemo, useState } from 'react';
import { Inbox, RefreshCw } from 'lucide-react';
import { Button } from '@publikit/ui';
import { CardView } from '@publikit/views';
import { defineDemo } from '../../kit';
import { Choice, Stage } from './controls';
import { ArticleCard } from './article-items';
import { ARTICLES, makeArticles, type Article } from './sample-data';

const COLUMNS = [1, 2, 3, 4, 5, 6] as const;
const GAPS = ['sm', 'md', 'lg'] as const;

function Grid() {
  const [columns, setColumns] = useState<(typeof COLUMNS)[number]>(4);
  const [gap, setGap] = useState<(typeof GAPS)[number]>('md');
  const [selectedId, setSelectedId] = useState<string | null>('article-2');

  return (
    <Stage
      controls={
        <>
          <Choice label="Columns" value={columns} options={COLUMNS} onChange={setColumns} />
          <Choice label="Gap" value={gap} options={GAPS} onChange={setGap} />
        </>
      }
    >
      <CardView<Article>
        items={ARTICLES}
        columns={columns}
        gap={gap}
        selectedItemId={selectedId}
        onItemSelect={(item) => setSelectedId(item.id)}
        renderItem={(item, state) => <ArticleCard item={item} state={state} />}
      />
    </Stage>
  );
}

function ReadOnly() {
  return (
    <CardView<Article>
      items={ARTICLES.slice(0, 6)}
      columns={3}
      renderItem={(item, state) => <ArticleCard item={item} state={state} />}
    />
  );
}

function WithSyncSlot() {
  return (
    <CardView<Article>
      items={ARTICLES.slice(0, 4)}
      columns={4}
      renderItem={(item, state) => <ArticleCard item={item} state={state} />}
      syncSlot={
        <div className="mb-4 flex justify-center">
          <Button size="sm" variant="secondary">
            <RefreshCw />3 new articles
          </Button>
        </div>
      }
    />
  );
}

function LoadingMore() {
  return (
    <CardView<Article>
      items={ARTICLES.slice(0, 4)}
      columns={4}
      renderItem={(item, state) => <ArticleCard item={item} state={state} />}
      infiniteScroll={{ enabled: true, hasNextPage: true, isFetchingNextPage: true, onLoadMore: () => undefined }}
    />
  );
}

function Loading() {
  return <CardView<Article> items={[]} loading columns={4} renderItem={() => null} />;
}

function Empty() {
  return <CardView<Article> items={[]} renderItem={() => null} />;
}

function EmptyCustom() {
  return (
    <CardView<Article>
      items={[]}
      renderItem={() => null}
      emptyMessage="No articles on this desk yet"
      emptyIcon={<Inbox className="h-10 w-10 text-muted-foreground" aria-hidden />}
    />
  );
}

function ManyItems() {
  const items = useMemo(() => makeArticles(300), []);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  return (
    <Stage>
      <CardView<Article>
        items={items}
        columns={5}
        gap="sm"
        selectedItemId={selectedId}
        onItemSelect={(item) => setSelectedId(item.id)}
        renderItem={(item, state) => <ArticleCard item={item} state={state} />}
      />
    </Stage>
  );
}

export default defineDemo({
  entry: '@publikit/views',
  title: 'Card View',
  description:
    'A responsive grid over `{ id }` items. The view only lays out: `renderItem` draws each card, binds `state.onSelect` to its own control and paints `state.selected`.',
  covers: ['CardView'],
  stories: [
    { name: 'Grid', description: 'Column count and gap as knobs; click a card title to select it.', height: 560, render: Grid },
    { name: 'Without selection', description: 'No `onItemSelect`: the cards get no select control.', render: ReadOnly },
    { name: 'Sync slot', description: '`syncSlot` puts a host control above the grid.', render: WithSyncSlot },
    { name: 'Loading more', description: '`infiniteScroll` while the next page is being fetched.', render: LoadingMore },
    { name: 'Loading', render: Loading },
    { name: 'Empty', render: Empty },
    { name: 'Empty, custom message and icon', render: EmptyCustom },
    { name: 'Three hundred items', height: 560, render: ManyItems },
  ],
});
