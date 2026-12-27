import { useState } from 'react';
import { Button, GRID_COLUMN_CLASSES, VirtualList, useGridColumnCount } from '@publikit/ui';
import { defineDemo } from '../../kit';

const reports = Array.from({ length: 500 }, (_, index) => ({
  id: String(index + 1),
  name: `Field report ${index + 1}`,
  summary: index % 3 === 0 ? 'Check the final dates with the photo desk before scheduling publication.' : 'Ready for review.',
}));

function Reports() {
  const [compact, setCompact] = useState(false);
  return (
    <div className="flex h-96 w-full max-w-sm flex-col gap-2">
      <Button variant="outline" aria-pressed={compact} onClick={() => setCompact(value => !value)}>
        Compact spacing
      </Button>
      <VirtualList
        count={reports.length}
        getKey={index => reports[index].id}
        gapPx={compact ? 0 : 16}
        estimateSize={80}
        className="flex-1"
      >
        {index => (
          <article className="rounded-md border p-3 text-sm">
            <h3 className="font-medium">{reports[index].name}</h3>
            <p className="text-muted-foreground">{reports[index].summary}</p>
          </article>
        )}
      </VirtualList>
    </div>
  );
}

function GridRows() {
  const columns = useGridColumnCount(3);
  return (
    <div className="h-72">
      <VirtualList count={Math.ceil(reports.length / columns)} estimateSize={64} gapPx={8}>
        {row => (
          <div className={`grid gap-2 ${GRID_COLUMN_CLASSES[3]}`}>
            {reports.slice(row * columns, (row + 1) * columns).map(report => (
              <div key={report.id} className="rounded-md border p-3 text-sm">{report.name}</div>
            ))}
          </div>
        )}
      </VirtualList>
    </div>
  );
}

function DenseRows() {
  return (
    <div className="h-72 w-full max-w-sm rounded-lg border py-2">
      <VirtualList count={2000} estimateSize={24} overscan={12}>
        {index => <p className="truncate px-2 py-1 font-mono text-xs">Log line {index + 1}</p>}
      </VirtualList>
    </div>
  );
}

function Short() {
  return (
    <div className="h-48 w-full max-w-sm rounded-lg border p-2">
      <VirtualList count={3} estimateSize={24} gapPx={8}>
        {index => <p>{reports[index].name}</p>}
      </VirtualList>
    </div>
  );
}

function Empty() {
  return (
    <div className="h-32 w-full max-w-sm rounded-lg border">
      <VirtualList count={0} estimateSize={40}>{() => null}</VirtualList>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Virtual List',
  description: 'Scroll through a long list of variable-height rows. Set the parent height and supply a stable key for each record.',
  covers: ['VirtualList', 'useGridColumnCount'],
  stories: [
    { name: 'Five hundred reports', description: 'Toggle the gap between measured reports.', render: Reports },
    { name: 'Responsive rows', render: GridRows },
    { name: 'Shorter than the viewport', render: Short },
    { name: 'Two thousand dense rows', render: DenseRows },
    { name: 'Empty', render: Empty },
  ],
});
