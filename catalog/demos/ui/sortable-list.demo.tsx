import { useState } from 'react';
import { GripVertical } from 'lucide-react';
import { Button, SortableList, SortableListHandle, SortableListItem, Switch } from '@publikit/ui';
import { defineDemo } from '../../kit';

const APPS: Record<string, string> = {
  feed: 'Feed',
  calendar: 'Calendar',
  files: 'Files',
  tasks: 'Tasks',
  wiki: 'Wiki',
};

function Row({ id, children }: { id: string; children?: React.ReactNode }) {
  return (
    <SortableListItem
      value={id}
      className="flex items-center gap-2 rounded-md border border-border bg-background p-2 text-sm data-[grabbed]:bg-muted data-[grabbed]:shadow-sm"
    >
      <SortableListHandle
        render={<Button type="button" variant="ghost" size="icon-sm" />}
        aria-label={`Reorder ${APPS[id]}`}
      >
        <GripVertical className="h-4 w-4 text-muted-foreground" aria-hidden />
      </SortableListHandle>
      <span className="min-w-0 flex-1 truncate">{APPS[id]}</span>
      {children}
    </SortableListItem>
  );
}

function Basic() {
  const [order, setOrder] = useState(Object.keys(APPS));
  return (
    <div className="max-w-xs space-y-2">
      <SortableList
        value={order}
        onValueChange={setOrder}
        itemLabel={(id) => APPS[id]}
        aria-label="Apps"
        className="space-y-1"
      >
        {({ order: current }) => current.map((id) => <Row key={id} id={id} />)}
      </SortableList>
      <p className="text-sm text-muted-foreground">Order: {order.map((id) => APPS[id]).join(', ')}</p>
    </div>
  );
}

function WithControls() {
  const [order, setOrder] = useState(['feed', 'calendar', 'files']);
  const [hidden, setHidden] = useState<readonly string[]>(['files']);
  return (
    <SortableList
      value={order}
      onValueChange={setOrder}
      itemLabel={(id) => APPS[id]}
      aria-label="Apps on the rail"
      className="max-w-xs space-y-1"
    >
      {({ order: current }) =>
        current.map((id) => (
          <Row key={id} id={id}>
            <Switch
              checked={!hidden.includes(id)}
              onCheckedChange={(checked) =>
                setHidden((previous) => (checked ? previous.filter((key) => key !== id) : [...previous, id]))
              }
              aria-label={`Show ${APPS[id]}`}
            />
          </Row>
        ))
      }
    </SortableList>
  );
}

function Horizontal() {
  const [order, setOrder] = useState(['feed', 'calendar', 'files', 'tasks']);
  return (
    <SortableList
      value={order}
      onValueChange={setOrder}
      orientation="horizontal"
      itemLabel={(id) => APPS[id]}
      aria-label="Tabs"
      className="flex gap-2"
    >
      {({ order: current }) => current.map((id) => <Row key={id} id={id} />)}
    </SortableList>
  );
}

const SECTIONS: Record<string, string[]> = { feed: ['tasks', 'wiki'], calendar: [], files: [] };

function NestedRow({ id }: { id: string }) {
  return (
    <div className="flex items-center gap-2 rounded-md border border-border bg-background p-2 text-sm">
      <SortableListHandle
        render={<Button type="button" variant="ghost" size="icon-sm" />}
        aria-label={`Reorder ${APPS[id]}`}
      >
        <GripVertical className="h-4 w-4 text-muted-foreground" aria-hidden />
      </SortableListHandle>
      <span className="min-w-0 flex-1 truncate">{APPS[id]}</span>
    </div>
  );
}

function Nested() {
  const [order, setOrder] = useState(Object.keys(SECTIONS));
  const [children, setChildren] = useState(SECTIONS);
  return (
    <div className="max-w-xs space-y-2">
      <SortableList value={order} onValueChange={setOrder} itemLabel={(id) => APPS[id]} className="space-y-1">
        {({ order: current }) =>
          current.map((id) => (
            <SortableListItem key={id} value={id} className="space-y-1 data-[dragging]:opacity-70">
              <NestedRow id={id} />
              {children[id]?.length ? (
                <SortableList
                  value={children[id]}
                  onValueChange={(next) => setChildren((previous) => ({ ...previous, [id]: next }))}
                  itemLabel={(child) => APPS[child]}
                  className="ms-6 space-y-1"
                >
                  {({ order: inner }) =>
                    inner.map((child) => (
                      <SortableListItem key={child} value={child} className="data-[dragging]:opacity-70">
                        <NestedRow id={child} />
                      </SortableListItem>
                    ))
                  }
                </SortableList>
              ) : null}
            </SortableListItem>
          ))
        }
      </SortableList>
      <p className="text-sm text-muted-foreground" data-testid="nested-order">
        {order.map((id) => (children[id]?.length ? `${APPS[id]} (${children[id].map((child) => APPS[child]).join(', ')})` : APPS[id])).join(', ')}
      </p>
    </div>
  );
}

function Disabled() {
  return (
    <SortableList defaultValue={['feed', 'calendar']} disabled aria-label="Locked apps" className="max-w-xs space-y-1">
      {({ order }) => order.map((id) => <Row key={id} id={id} />)}
    </SortableList>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Sortable List',
  description:
    'A list reordered by dragging a handle or with the keyboard: Space or Enter picks an item up, the arrows move it, Space or Enter drops it and Escape puts it back. Each step is announced.',
  covers: ['SortableList', 'SortableListItem', 'SortableListHandle'],
  stories: [
    { name: 'Basic', render: Basic },
    {
      name: 'Rows with their own controls',
      description: 'Only the handle picks a row up, so a switch or a button in the row keeps its own press.',
      render: WithControls,
    },
    { name: 'Horizontal', render: Horizontal },
    {
      name: 'A list inside an item',
      description:
        'Each level is a list of its own: an item moves with the list under it, and a handle picks up the nearest item around it.',
      render: Nested,
    },
    { name: 'Disabled', render: Disabled },
  ],
});
