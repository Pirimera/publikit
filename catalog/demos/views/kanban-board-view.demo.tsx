import { useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import { KanbanBoardView, type KanbanColumn } from '@publikit/views';
import { defineDemo } from '../../kit';
import { Stage } from './controls';
import { ArticleWorkItemCard } from './article-items';
import { ARTICLES, STATUS_LABELS, makeArticles, type Article, type ArticleStatus } from './sample-data';

const COLUMNS: KanbanColumn[] = [
  { id: 'draft', label: STATUS_LABELS.draft, color: 'bg-slate-500/20 text-slate-500' },
  { id: 'review', label: STATUS_LABELS.review, color: 'bg-amber-500/20 text-amber-600' },
  { id: 'scheduled', label: STATUS_LABELS.scheduled, color: 'bg-sky-500/20 text-sky-600' },
  { id: 'published', label: STATUS_LABELS.published, color: 'bg-emerald-500/20 text-emerald-600' },
];

const getStatus = (item: Article): string => item.status;

function isStatus(value: string): value is ArticleStatus {
  return value in STATUS_LABELS;
}

/** What a host does with `onItemMove`: change the column, then renumber that column in its new order. */
function moveArticle(items: Article[], itemId: string, toColumnId: string, toIndex?: number): Article[] {
  const moved = items.find((item) => item.id === itemId);
  if (!moved || !isStatus(toColumnId)) return items;
  const column = items
    .filter((item) => item.status === toColumnId && item.id !== itemId)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  column.splice(toIndex ?? column.length, 0, { ...moved, status: toColumnId });
  const renumbered = new Map(column.map((item, index) => [item.id, { ...item, sortOrder: index }]));
  return items.map((item) => renumbered.get(item.id) ?? item);
}

function useBoard(initial: Article[]) {
  const [items, setItems] = useState(initial);
  const [selectedId, setSelectedId] = useState<string | undefined>(initial[0]?.id);
  return {
    items,
    selectedId,
    select: (item: Article) => setSelectedId(item.id),
    move: (itemId: string, toColumnId: string, toIndex?: number) =>
      setItems((current) => moveArticle(current, itemId, toColumnId, toIndex)),
    add: (columnId: string) =>
      setItems((current) => {
        if (!isStatus(columnId)) return current;
        const id = `new-${current.length + 1}`;
        const draft: Article = {
          ...ARTICLES[0],
          id,
          name: 'Untitled article',
          title: 'Untitled article',
          summary: 'Added from the column.',
          status: columnId,
          sortOrder: current.length,
        };
        return [...current, draft];
      }),
  };
}

function Board() {
  const board = useBoard(ARTICLES);
  return (
    <Stage>
      <KanbanBoardView<Article>
        items={board.items}
        columns={COLUMNS}
        getItemColumnId={getStatus}
        getItemLabel={(item) => item.title}
        sortField="sortOrder"
        selectedItemId={board.selectedId}
        onItemSelect={board.select}
        onItemMove={board.move}
        onColumnCreate={board.add}
        renderItem={(item, state) => <ArticleWorkItemCard item={item} state={state} />}
      />
    </Stage>
  );
}

function ReadOnly() {
  return (
    <Stage>
      <KanbanBoardView<Article>
        items={ARTICLES}
        columns={COLUMNS}
        getItemColumnId={getStatus}
        getItemLabel={(item) => item.title}
        sortField="sortOrder"
        renderItem={(item, state) => <ArticleWorkItemCard item={item} state={state} />}
      />
    </Stage>
  );
}

const WIDE_COLUMNS: KanbanColumn[] = [
  { id: 'draft', label: 'Draft' },
  { id: 'review', label: 'In review' },
  { id: 'legal', label: 'Legal check' },
  { id: 'scheduled', label: 'Scheduled' },
  { id: 'published', label: 'Published' },
];

function CustomHeaderAndWidth() {
  const board = useBoard(ARTICLES.slice(0, 7));
  return (
    <Stage>
      <KanbanBoardView<Article>
        items={board.items}
        columns={WIDE_COLUMNS}
        getItemColumnId={getStatus}
        getItemLabel={(item) => item.title}
        sortField="sortOrder"
        columnWidth="w-80"
        selectedItemId={board.selectedId}
        onItemSelect={board.select}
        onItemMove={board.move}
        emptyColumnMessage="Drop an article here"
        renderColumnHeader={(column, items) => (
          <div className="mb-3 flex shrink-0 items-center justify-between border-b pb-2 text-sm">
            <span className="flex items-center gap-1.5 font-semibold">
              {column.id === 'legal' && <Lock className="h-3.5 w-3.5" aria-hidden />}
              {column.label}
            </span>
            <span className="text-xs text-muted-foreground">
              {items.reduce((total, item) => total + item.words, 0).toLocaleString('en')} words
            </span>
          </div>
        )}
        renderItem={(item, state) => <ArticleWorkItemCard item={item} state={state} />}
      />
    </Stage>
  );
}

function EmptyBoard() {
  const board = useBoard([]);
  return (
    <Stage>
      <KanbanBoardView<Article>
        items={board.items}
        columns={COLUMNS}
        getItemColumnId={getStatus}
        getItemLabel={(item) => item.title}
        sortField="sortOrder"
        onItemMove={board.move}
        onColumnCreate={board.add}
        labels={{ emptyColumn: 'Nothing here', addItem: 'Add article', addToColumn: (column) => `Add an article to ${column}` }}
        renderItem={(item, state) => <ArticleWorkItemCard item={item} state={state} />}
      />
    </Stage>
  );
}

function ManyCards() {
  const initial = useMemo(() => makeArticles(300), []);
  const board = useBoard(initial);
  return (
    <Stage>
      <KanbanBoardView<Article>
        items={board.items}
        columns={COLUMNS}
        getItemColumnId={getStatus}
        getItemLabel={(item) => item.title}
        sortField="sortOrder"
        selectedItemId={board.selectedId}
        onItemSelect={board.select}
        onItemMove={board.move}
        renderItem={(item, state) => <ArticleWorkItemCard item={item} state={state} />}
      />
    </Stage>
  );
}

export default defineDemo({
  entry: '@publikit/views',
  title: 'Kanban Board View',
  description:
    'Columns of cards with drag between and within columns. The board only moves cards: the card comes from `renderItem` (here a `WorkItemCard` from `@publikit/ui`), and its select button also takes the keyboard move (Shift + arrow keys).',
  covers: ['KanbanBoardView'],
  stories: [
    {
      name: 'Board',
      description: 'Drag a card, or focus a title: arrow keys and Home / End move between cards, Shift + an arrow key moves the card. Hover a column header for its add button; cards sort by `sortOrder`.',
      height: 640,
      render: Board,
    },
    { name: 'Read-only', description: 'No `onItemMove`, `onItemSelect` or `onColumnCreate`: nothing drags and cards have no control.', height: 520, render: ReadOnly },
    {
      name: 'Custom header and width',
      description: '`renderColumnHeader`, `columnWidth="w-80"`, columns without a colour, an empty column with `emptyColumnMessage`; five columns scroll sideways.',
      height: 560,
      render: CustomHeaderAndWidth,
    },
    { name: 'Empty board', description: 'Every column empty, with the add button and translated `labels`.', height: 320, render: EmptyBoard },
    { name: 'Three hundred cards', description: 'Each column scrolls on its own.', height: 640, render: ManyCards },
  ],
});
