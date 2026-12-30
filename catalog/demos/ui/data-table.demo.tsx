import { useState } from 'react';
import { Button, DataTable, type DataTableColumn, type DataTableSort } from '@publikit/ui';
import { defineDemo } from '../../kit';

interface Row {
  id: string;
  name: string;
  desk: string;
}

const ROWS: Row[] = [
  { id: '1', name: 'Morning brief', desk: 'News' },
  { id: '2', name: 'City desk', desk: 'Local' },
  { id: '3', name: 'Match report', desk: 'Sport' },
];

const COLUMNS: DataTableColumn<Row>[] = [
  { id: 'name', header: 'Name', cell: (row) => row.name, sortable: true },
  { id: 'desk', header: 'Desk', cell: (row) => row.desk, sortable: true, width: 140 },
];

function Sortable() {
  const [sort, setSort] = useState<DataTableSort[]>([{ id: 'name', direction: 'asc' }]);
  const [selected, setSelected] = useState<string[]>([]);
  const rows = [...ROWS].sort((a, b) => {
    const key = sort[0]?.id === 'desk' ? 'desk' : 'name';
    const direction = sort[0]?.direction === 'desc' ? -1 : 1;
    return a[key].localeCompare(b[key]) * direction;
  });
  return (
    <div className="h-64">
      <DataTable
        rows={rows}
        columns={COLUMNS}
        sort={sort}
        onSortChange={setSort}
        selectedIds={selected}
        onSelectionChange={setSelected}
        onRowSelect={(row) => setSelected([row.id])}
      />
    </div>
  );
}

const assignments = Array.from({ length: 69 }, (_, index) => ({
  id: String(index + 1),
  name: `Assignment ${index + 1}`,
  desk: ROWS[index % ROWS.length].desk,
}));

function Compact() {
  const [compact, setCompact] = useState(true);
  return (
    <div>
      <Button variant="outline" size="sm" className="mb-2" aria-pressed={compact} onClick={() => setCompact(value => !value)}>
        Compact rows
      </Button>
      <div className="h-[398px]">
        <DataTable rows={assignments} columns={COLUMNS} density={compact ? 'compact' : 'regular'} labels={{ table: 'Assignments' }} />
      </div>
    </div>
  );
}

function WeeklyTotals() {
  const rows = [
    { id: 'News', counts: [9, 7, 13, 10, 8] },
    { id: 'Local', counts: [4, 6, 3, 7, 5] },
    { id: 'Sport', counts: [6, 3, 5, 4, 9] },
  ];
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const columns: DataTableColumn<typeof rows[number]>[] = [
    { id: 'desk', header: 'Desk', pin: 'start', width: 90, cell: row => row.id },
    ...days.map((day, index) => ({ id: day, header: day, width: 90, cell: (row: typeof rows[number]) => row.counts[index] })),
    { id: 'total', header: 'Total', pin: 'end', width: 90, cell: row => row.counts.reduce((sum, n) => sum + n, 0) },
  ];
  return (
    <div className="h-48 w-[min(520px,80vw)]">
      <DataTable rows={rows} columns={columns} labels={{ table: 'Weekly assignments' }} />
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Data Table',
  description: 'A grid with column sort, multi-select and keyboard focus. TableView builds on it.',
  covers: ['DataTable'],
  stories: [
    { name: 'Sort and select', render: Sortable },
    { name: 'Compact rows', description: 'Move between assignments with the arrow keys or jump to the last cell with Ctrl+End.', render: Compact },
    { name: 'Pinned columns', description: 'Follow the daily counts with the arrow keys. The desk and weekly total stay in view.', render: WeeklyTotals },
  ],
});
