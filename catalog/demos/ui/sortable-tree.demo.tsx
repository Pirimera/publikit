import { useState } from 'react';
import { GripVertical } from 'lucide-react';
import {
  Button,
  SortableTree,
  SortableTreeHandle,
  SortableTreeRow,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  type SortableTreeRowData,
} from '@publikit/ui';
import { defineDemo } from '../../kit';

const CHANNELS: Record<string, { name: string; members: number }> = {
  news: { name: 'News', members: 14 },
  politics: { name: 'Politics', members: 6 },
  economy: { name: 'Economy', members: 5 },
  sport: { name: 'Sport', members: 9 },
  football: { name: 'Football', members: 4 },
  culture: { name: 'Culture', members: 7 },
};

const ROWS: SortableTreeRowData[] = [
  { key: 'news', depth: 0 },
  { key: 'politics', depth: 1 },
  { key: 'economy', depth: 1 },
  { key: 'sport', depth: 0 },
  { key: 'football', depth: 1 },
  { key: 'culture', depth: 0 },
];

function Handle({ id }: { id: string }) {
  return (
    <SortableTreeHandle
      render={<Button type="button" variant="ghost" size="icon-sm" />}
      aria-label={`Move ${CHANNELS[id].name}`}
    >
      <GripVertical className="h-4 w-4 text-muted-foreground" aria-hidden />
    </SortableTreeHandle>
  );
}

function Outline({ maxDepth, disabled, preview }: { maxDepth?: number; disabled?: boolean; preview?: boolean }) {
  const [rows, setRows] = useState(ROWS);
  const [last, setLast] = useState('Nothing moved yet.');
  return (
    <div className="max-w-sm space-y-2">
      <SortableTree
        value={rows}
        onValueChange={(next, { key, parent, index }) => {
          setRows(next);
          setLast(`${CHANNELS[key].name} → ${parent ? CHANNELS[parent].name : 'top level'}, place ${index + 1}`);
        }}
        itemLabel={(id) => CHANNELS[id].name}
        maxDepth={maxDepth}
        disabled={disabled}
        preview={preview}
        aria-label="Channels"
        className={preview ? 'max-h-40 space-y-1 overflow-y-auto' : 'space-y-1'}
      >
        {({ rows: current }) =>
          current.map((row) => (
            <SortableTreeRow
              key={row.key}
              value={row.key}
              className="flex items-center gap-2 rounded-md border border-border bg-background p-2 text-sm data-[grabbed]:bg-muted data-[grabbed]:shadow-sm data-[drag-preview]:shadow-lg"
              style={{ marginInlineStart: row.depth * 24 }}
            >
              <Handle id={row.key} />
              <span className="min-w-0 flex-1 truncate">{CHANNELS[row.key].name}</span>
            </SortableTreeRow>
          ))
        }
      </SortableTree>
      <p className="text-sm text-muted-foreground">{last}</p>
    </div>
  );
}

function Basic() {
  return <Outline />;
}

function TwoLevels() {
  return <Outline maxDepth={1} />;
}

function WithCopy() {
  return <Outline preview />;
}

function Disabled() {
  return <Outline disabled />;
}

function AsTable() {
  const [rows, setRows] = useState(ROWS);
  return (
    <Table className="max-w-md">
      <TableHeader>
        <TableRow>
          <TableHead>Channel</TableHead>
          <TableHead>Members</TableHead>
        </TableRow>
      </TableHeader>
      <SortableTree value={rows} onValueChange={setRows} itemLabel={(id) => CHANNELS[id].name} render={<TableBody />}>
        {({ rows: current }) =>
          current.map((row) => (
            <SortableTreeRow
              key={row.key}
              value={row.key}
              render={<TableRow />}
              className="data-[grabbed]:bg-muted"
            >
              <TableCell>
                <div className="flex items-center gap-2" style={{ paddingInlineStart: row.depth * 24 }}>
                  <Handle id={row.key} />
                  {CHANNELS[row.key].name}
                </div>
              </TableCell>
              <TableCell>{CHANNELS[row.key].members}</TableCell>
            </SortableTreeRow>
          ))
        }
      </SortableTree>
    </Table>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Sortable Tree',
  description:
    'A tree reordered and nested by dragging a handle or with the keyboard: Space or Enter picks a row up with everything under it, Up and Down move it, Left and Right change its level, Space or Enter drops it and Escape puts it back. Each step is announced.',
  covers: ['SortableTree', 'SortableTreeRow', 'SortableTreeHandle'],
  stories: [
    {
      name: 'Basic',
      description: 'Drag a handle up or down to move a row with everything under it, sideways to change its level. Or Space, the arrow keys, Space.',
      render: Basic,
    },
    { name: 'Two levels', description: '`maxDepth={1}`: a row with children cannot go under another.', render: TwoLevels },
    { name: 'In a table', description: 'The tree sets no role: `render` makes it a table body and its rows table rows.', render: AsTable },
    { name: 'Scrolling, with a copy', description: '`preview` drags a copy above the page and scrolls near the edges.', render: WithCopy },
    { name: 'Disabled', render: Disabled },
  ],
});
