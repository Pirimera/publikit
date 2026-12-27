import { CardGridSkeleton, CardSkeleton, LoadingState } from '@publikit/ui';
import { defineDemo } from '../../kit';

const TABLE_COLUMNS = [
  { key: 'title', label: 'Title' },
  { key: 'owner', label: 'Owner' },
  { key: 'status', label: 'Status' },
  { key: 'updated', label: 'Updated' },
];

function Grid() {
  return <LoadingState variant="grid" columns={4} rows={1} label="Loading cards" />;
}

function TableVariant() {
  return <LoadingState variant="table" rows={4} showCheckbox tableColumns={TABLE_COLUMNS} label="Loading table" />;
}

function ListVariant() {
  return <LoadingState variant="list" rows={4} label="Loading list" />;
}

function TimelineVariant() {
  return <LoadingState variant="timeline" rows={3} label="Loading timeline" />;
}

function ColumnsVariant() {
  return <LoadingState variant="columns" columns={3} label="Loading board" />;
}

function Spinner() {
  return (
    <div className="grid gap-2 md:grid-cols-2">
      <LoadingState variant="spinner" label="Loading documents…" className="h-56" />
      <LoadingState variant="spinner" className="h-56" />
    </div>
  );
}

function Card() {
  return (
    <div className="flex flex-wrap gap-4">
      <CardSkeleton className="w-64" />
      <CardSkeleton className="w-40" style={{ opacity: 0.6 }} />
    </div>
  );
}

function CardGrid() {
  return (
    <div className="space-y-2">
      <CardGridSkeleton count={3} columns={3} className="p-0" role="status" aria-busy aria-label="Loading three cards" />
      <CardGridSkeleton count={6} columns={6} className="p-0" role="status" aria-busy aria-label="Loading six cards" />
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Loading State',
  description: 'Skeletons shaped like the layout that is loading, a spinner, and the card skeletons they are built from.',
  covers: ['LoadingState', 'CardSkeleton', 'CardGridSkeleton'],
  stories: [
    { name: 'Grid', description: 'The default variant: `rows` × `columns` card skeletons.', render: Grid },
    { name: 'Table', description: 'One placeholder cell per column, with the checkbox column.', render: TableVariant },
    { name: 'List', render: ListVariant },
    { name: 'Timeline', render: TimelineVariant },
    { name: 'Columns', description: 'Board columns; wider than the frame, so it scrolls.', render: ColumnsVariant },
    { name: 'Spinner', description: 'With a visible label, and without one.', render: Spinner },
    { name: 'CardSkeleton', render: Card },
    { name: 'CardGridSkeleton', description: 'Three and six columns.', render: CardGrid },
  ],
});
