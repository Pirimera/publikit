import { useMemo, useState } from 'react';
import { ListView, ViewSelectionBar } from '@publikit/views';
import { defineDemo } from '../../kit';
import { Stage } from './controls';
import { ArticleRow } from './article-items';
import { ARTICLES, makeArticles, type Article } from './sample-data';

function Rows() {
  const [selectedId, setSelectedId] = useState<string | null>('article-3');
  const [checked, setChecked] = useState<string[]>(['article-1', 'article-2']);
  return (
    <Stage>
      <div className="flex h-full flex-col">
        <ViewSelectionBar
          count={checked.length}
          label={`${checked.length} selected`}
          clearLabel="Clear"
          onClear={() => setChecked([])}
        />
        <div className="min-h-0 flex-1">
          <ListView<Article>
            items={ARTICLES}
            selectedItemId={selectedId}
            onItemSelect={(item) => setSelectedId(item.id)}
            selection={{ selectedIds: checked, onSelectionChange: setChecked }}
            renderItem={(item, state) => <ArticleRow item={item} state={state} />}
          />
        </div>
      </div>
    </Stage>
  );
}

function NotSelectable() {
  return (
    <ListView<Article>
      items={ARTICLES.slice(0, 4)}
      onItemSelect={undefined}
      renderItem={(item, state) => <ArticleRow item={item} state={state} />}
    />
  );
}

function LoadingMore() {
  return (
    <ListView<Article>
      items={ARTICLES.slice(0, 3)}
      renderItem={(item, state) => <ArticleRow item={item} state={state} />}
      infiniteScroll={{ enabled: true, hasNextPage: true, isFetchingNextPage: true, onLoadMore: () => undefined }}
    />
  );
}

function RetryPage() {
  const [failed, setFailed] = useState(true);
  return (
    <Stage>
      <ListView<Article>
        items={failed ? ARTICLES.slice(0, 1) : ARTICLES.slice(0, 4)}
        renderItem={(item, state) => <ArticleRow item={item} state={state} />}
        infiniteScroll={{
          hasNextPage: failed,
          isFetchNextPageError: failed,
          onLoadMore: () => setFailed(false),
        }}
      />
    </Stage>
  );
}

function Loading() {
  return <ListView<Article> items={[]} loading renderItem={() => null} />;
}

function Empty() {
  return <ListView<Article> items={[]} renderItem={() => null} emptyMessage="Nothing filed today" />;
}

function ManyItems() {
  const items = useMemo(() => makeArticles(300), []);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  return (
    <Stage>
      <ListView<Article>
        items={items}
        selectedItemId={selectedId}
        onItemSelect={(item) => setSelectedId(item.id)}
        renderItem={(item, state) => <ArticleRow item={item} state={state} />}
      />
    </Stage>
  );
}

export default defineDemo({
  entry: '@publikit/views',
  title: 'List View',
  description:
    'A vertical list of the host\'s `renderItem`. Only rows near the viewport and active rows stay mounted. Column layouts are `TableView`.',
  covers: ['ListView', 'ViewSelectionBar'],
  stories: [
    { name: 'Rows', description: 'Rows from `renderItem`, with selection.', height: 520, render: Rows },
    { name: 'Not selectable', description: 'No `onItemSelect`: the row is not a control.', render: NotSelectable },
    { name: 'Loading more', render: LoadingMore },
    { name: 'Loading', render: Loading },
    { name: 'Retry a failed page', description: 'Keep the first row and retry to show three more.', height: 440, render: RetryPage },
    { name: 'Empty', render: Empty },
    { name: 'Three hundred items', description: 'The frame mounts the rows in view, not all three hundred.', height: 520, render: ManyItems },
  ],
});
