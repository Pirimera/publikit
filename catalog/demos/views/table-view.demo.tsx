import { useMemo, useState } from 'react';
import { TableProperties } from 'lucide-react';
import { Button } from '@publikit/ui';
import { TableView, type TableSortState, type TableViewColumn } from '@publikit/views';
import { defineDemo } from '../../kit';
import { Stage } from './controls';
import { StatusBadge } from './article-items';
import { ARTICLES, STATUS_LABELS, makeArticles, useDateFormatters, type Article } from './sample-data';

function useColumns(): TableViewColumn<Article>[] {
  const { formatRelative } = useDateFormatters();
  return useMemo(
    () => [
      { key: 'title', label: 'Title', sortable: true, render: (item) => <span className="font-medium">{item.title}</span> },
      { key: 'author', label: 'Author', sortable: true, width: '160px', value: (item) => item.author },
      { key: 'category', label: 'Desk', sortable: true, width: '110px', value: (item) => item.category },
      { key: 'status', label: 'Status', width: '120px', render: (item) => <StatusBadge status={item.status} /> },
      { key: 'words', label: 'Words', sortable: true, width: '90px', render: (item) => item.words.toLocaleString('en') },
      {
        key: 'created',
        label: 'Created',
        sortable: true,
        sortField: 'createdAt',
        width: '150px',
        render: (item) => formatRelative(new Date(item.createdAt)),
      },
      { key: 'location', label: 'Location', width: '130px', value: (item) => item.location },
    ],
    [formatRelative],
  );
}

function sortArticles(items: Article[], sort: readonly TableSortState[]): Article[] {
  const first = sort[0];
  if (!first) return items;
  const field = first.field;
  if (field !== 'title' && field !== 'author' && field !== 'category' && field !== 'words' && field !== 'createdAt') return items;
  const direction = first.direction === 'asc' ? 1 : -1;
  return [...items].sort((a, b) => {
    const left = a[field];
    const right = b[field];
    if (typeof left === 'number' && typeof right === 'number') return (left - right) * direction;
    return String(left).localeCompare(String(right)) * direction;
  });
}

function SortAndColumns() {
  const columns = useColumns();
  const [sort, setSort] = useState<TableSortState[]>([{ field: 'createdAt', direction: 'desc' }]);
  const [visible, setVisible] = useState(['title', 'author', 'status', 'words', 'created']);
  const [selectedId, setSelectedId] = useState<string | null>('article-4');
  const items = useMemo(() => sortArticles(ARTICLES, sort), [sort]);

  return (
    <Stage>
      <TableView<Article>
        items={items}
        columns={columns}
        sort={sort}
        onSortChange={setSort}
        visibleColumnKeys={visible}
        onVisibleColumnsChange={setVisible}
        selectedItemId={selectedId}
        onItemSelect={(item) => setSelectedId(item.id)}
      />
    </Stage>
  );
}

function Plain() {
  const columns = useColumns();
  return <TableView<Article> items={ARTICLES.slice(0, 5)} columns={columns.slice(0, 4)} />;
}

function LongContent() {
  const columns: TableViewColumn<Article>[] = [
    { key: 'title', label: 'Title', value: (item) => item.title },
    { key: 'summary', label: 'Summary', value: (item) => item.summary },
    { key: 'tags', label: 'Tags', render: (item) => item.tags.join(', ') },
    { key: 'status', label: 'Status', render: (item) => STATUS_LABELS[item.status] },
  ];
  return <TableView<Article> items={[ARTICLES[11], ARTICLES[0], ARTICLES[8]]} columns={columns} />;
}

function ColumnPickerLabel() {
  const columns = useColumns();
  const [visible, setVisible] = useState(['title', 'status']);
  return (
    <TableView<Article>
      items={ARTICLES.slice(0, 4)}
      columns={columns}
      visibleColumnKeys={visible}
      onVisibleColumnsChange={setVisible}
      columnPickerLabel="Fields"
    />
  );
}

function LoadingMore() {
  const columns = useColumns();
  return (
    <TableView<Article>
      items={ARTICLES.slice(0, 3)}
      columns={columns.slice(0, 4)}
      infiniteScroll={{ enabled: true, hasNextPage: true, isFetchingNextPage: true, onLoadMore: () => undefined }}
    />
  );
}

function Loading() {
  const columns = useColumns();
  return <TableView<Article> items={[]} loading columns={columns.slice(0, 5)} />;
}

function Empty() {
  const columns = useColumns();
  return (
    <TableView<Article>
      items={[]}
      columns={columns}
      emptyMessage="No articles match these filters"
      emptyIcon={<TableProperties className="h-10 w-10 text-muted-foreground" aria-hidden />}
    />
  );
}

function ManyRows() {
  const columns = useColumns();
  const all = useMemo(() => makeArticles(400), []);
  const [sort, setSort] = useState<TableSortState[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const items = useMemo(() => sortArticles(all, sort), [all, sort]);
  return (
    <Stage>
      <TableView<Article>
        items={items}
        columns={columns}
        sort={sort}
        onSortChange={setSort}
        selectedItemId={selectedId}
        onItemSelect={(item) => setSelectedId(item.id)}
      />
    </Stage>
  );
}

function Grouped() {
  const columns = useColumns();
  const items = useMemo(() => makeArticles(129), []);
  const [closed, setClosed] = useState(['Archive']);
  const showArchive = closed.includes('Archive');
  const compare = (
    <Button size="sm" variant="outline" onClick={() => setClosed([showArchive ? 'Recent' : 'Archive'])}>
      {showArchive ? 'Compare with archive' : 'Compare with recent'}
    </Button>
  );
  return (
    <Stage controls={compare}>
      <TableView
        items={items}
        columns={columns.slice(0, 3)}
        groupBy={article => article.sortOrder < 30 ? 'Recent' : article.sortOrder < 99 ? 'Earlier' : 'Archive'}
        collapsedGroupIds={closed}
        onCollapsedGroupsChange={setClosed}
        density="compact"
      />
    </Stage>
  );
}

export default defineDemo({
  entry: '@publikit/views',
  title: 'Table View',
  description:
    'A data table with sortable headers and a column picker. Sorting and visibility are controlled: the view reports the request and the host reorders or hides.',
  covers: ['TableView'],
  stories: [
    {
      name: 'Sorting, columns and selection',
      description: 'Click a header to sort, use Columns to show or hide, click a row to select it.',
      height: 560,
      render: SortAndColumns,
    },
    { name: 'Plain', description: 'No sort handler, no picker, no selection.', render: Plain },
    { name: 'Long content', description: 'Cells without a width, with long text.', render: LongContent },
    { name: 'Column picker label', description: '`columnPickerLabel` overrides `labels.columns`; the last visible column cannot be hidden.', render: ColumnPickerLabel },
    { name: 'Loading more', render: LoadingMore },
    { name: 'Loading', render: Loading },
    { name: 'Empty', render: Empty },
    { name: 'Four hundred rows', height: 560, render: ManyRows },
    { name: 'Collapsible groups', description: 'Collapse Recent to bring the earlier articles into view.', height: 480, render: Grouped },
  ],
});
