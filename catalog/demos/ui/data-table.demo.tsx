import { useState } from 'react';
import { DataTable, type DataTableColumn, type DataTableSort } from '@publikit/ui';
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

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Data Table',
  description: 'A grid with column sort, multi-select and keyboard focus. TableView builds on it.',
  covers: ['DataTable'],
  stories: [{ name: 'Sort and select', render: Sortable }],
});
