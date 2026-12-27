import { useState, type ReactNode } from 'react';
import { Button, StatCard, WorkItemCard } from '@publikit/ui';
import { CardView, InboxView, ListView, TableView, type ViewItemState } from '@publikit/views';
import { defineDemo } from '../../kit';
import { records, type RecordItem } from './records';

const options = ['Card', 'List', 'Table', 'Inbox', 'Summary'] as const;
type Layout = typeof options[number];

function SwitchLayout() {
  const [layout, setLayout] = useState<Layout>('Card');
  const [selectedItemId, select] = useState(records[0].id);
  const data = {
    items: records,
    selectedItemId,
    onItemSelect: (row: RecordItem) => select(row.id),
  };
  const card = (row: RecordItem, state: ViewItemState) => <WorkItemCard {...state} title={row.label} />;
  const layouts = {
    Card: () => <CardView {...data} columns={2} renderItem={card} />,
    List: () => <ListView {...data} renderItem={card} />,
    Table: () => <TableView<RecordItem> {...data} columns={[
      { key: 'label', label: 'Task', value: row => row.label },
      { key: 'stage', label: 'Stage', value: row => row.stage },
    ]} />,
    Inbox: () => <InboxView {...data} getItemLabel={row => row.label} renderItem={row => row.label}
      renderPreview={row => <p className="p-4">{row.detail}</p>} />,
    Summary: () => (
      <div className="grid gap-3 p-4 sm:grid-cols-2">
        <StatCard label="Loaded" value={records.length} />
        <StatCard label="Ready" value={records.filter(row => row.stage === 'ready').length} />
      </div>
    ),
  } satisfies Record<Layout, () => ReactNode>;

  return (
    <div className="flex h-full flex-col">
      <div role="group" aria-label="Layout" className="flex flex-wrap gap-1 border-b p-2">
        {options.map(option => (
          <Button key={option} size="sm" variant={layout === option ? 'secondary' : 'ghost'}
            aria-pressed={layout === option} onClick={() => setLayout(option)}>{option}</Button>
        ))}
      </div>
      <div className="min-h-0 flex-1">{layouts[layout]()}</div>
    </div>
  );
}

export default defineDemo({
  kind: 'recipe',
  entry: '@publikit/views',
  title: 'Switch layouts',
  description: 'Choose the layouts a page supports. Keep selection in the host and compose a summary from the loaded records.',
  covers: ['CardView', 'ListView', 'TableView', 'InboxView'],
  imports: [
    { entry: '@publikit/views', names: ['CardView', 'ListView', 'TableView', 'InboxView'] },
    { entry: '@publikit/ui', names: ['Button', 'StatCard', 'WorkItemCard'] },
  ],
  stories: [{ name: 'One selection across layouts', render: SwitchLayout, height: 480 }],
});
