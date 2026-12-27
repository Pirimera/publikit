import { useState } from 'react';
import { GripVertical } from 'lucide-react';
import {
  Button,
  SortableLists,
  SortableListsGroup,
  SortableListsHandle,
  SortableListsItem,
  SortableListsTarget,
  type SortableListsValue,
} from '@publikit/ui';
import { defineDemo } from '../../kit';

const NAMES: Record<string, string> = {
  todo: 'To do',
  done: 'Done',
  brief: 'Write the brief',
  layout: 'Lay out the page',
  photos: 'Pick the photos',
  proof: 'Proofread',
  layers: 'Layers',
  header: 'Header',
  footer: 'Footer',
  logo: 'Logo',
  title: 'Title',
  photo: 'Photo',
  caption: 'Caption',
  page: 'Page number',
  sidebar: 'Sidebar',
};

const ITEM_CLASS =
  'flex items-center gap-2 rounded-md border border-border bg-background p-1.5 text-sm data-[grabbed]:bg-muted data-[dragging]:opacity-40 data-[drag-preview]:shadow-md';

function Row({ id, className }: { id: string; className?: string }) {
  return (
    <SortableListsItem value={id} className={className ?? ITEM_CLASS}>
      <SortableListsHandle
        render={<Button type="button" variant="ghost" size="icon-sm" />}
        aria-label={`Move ${NAMES[id]}`}
      >
        <GripVertical className="h-4 w-4 text-muted-foreground" aria-hidden />
      </SortableListsHandle>
      <span className="min-w-0 flex-1 truncate">{NAMES[id]}</span>
    </SortableListsItem>
  );
}

function TwoLists() {
  const [value, setValue] = useState<SortableListsValue>({
    todo: ['brief', 'layout', 'photos'],
    done: ['proof'],
  });
  return (
    <SortableLists
      value={value}
      onValueChange={setValue}
      itemLabel={(key) => NAMES[key]}
      listLabel={(list) => NAMES[list]}
      className="grid max-w-lg grid-cols-2 gap-4"
    >
      {({ lists }) =>
        Object.keys(value).map((list) => (
          <div key={list} className="space-y-2">
            <p className="text-sm font-medium">{NAMES[list]}</p>
            <SortableListsGroup
              value={list}
              className="min-h-24 space-y-1 rounded-md border border-dashed border-border p-1 data-[over]:border-primary/50 data-[over]:bg-primary/5"
            >
              {(lists[list] ?? []).map((id) => (
                <Row key={id} id={id} />
              ))}
            </SortableListsGroup>
          </div>
        ))
      }
    </SortableLists>
  );
}

const GROUPS = ['header', 'footer', 'sidebar'];

function Nested() {
  const [value, setValue] = useState<SortableListsValue>({
    layers: ['title', 'header', 'photo', 'footer', 'caption', 'sidebar'],
    header: ['logo'],
    footer: [],
  });
  // Sidebar is collapsed: its layers are not on screen, so it is a target, not a list.
  const [inSidebar, setInSidebar] = useState(['page']);
  const [last, setLast] = useState('');
  return (
    <div className="max-w-xs space-y-2">
      <SortableLists
        value={value}
        onValueChange={(next, { key, from, to, index }) => {
          setValue(next);
          setLast(`${NAMES[key]}: ${NAMES[from]} → ${NAMES[to]}, ${index}`);
        }}
        // A group never goes inside a group.
        accepts={(key, list) => list === 'layers' || !GROUPS.includes(key)}
        onTargetDrop={({ key, target }) => {
          setValue((previous) =>
            Object.fromEntries(Object.entries(previous).map(([list, keys]) => [list, keys.filter((id) => id !== key)])),
          );
          setInSidebar((previous) => [...previous, key]);
          setLast(`${NAMES[key]}: dropped on ${NAMES[target]}`);
        }}
        itemLabel={(key) => NAMES[key]}
        listLabel={(list) => NAMES[list]}
      >
        {({ lists }) => (
          <SortableListsGroup value="layers" className="space-y-1">
            {(lists.layers ?? []).map((id) =>
              id === 'sidebar' ? (
                <SortableListsTarget
                  key={id}
                  value={id}
                  className="rounded-md data-[over]:ring-2 data-[over]:ring-primary/50"
                >
                  <Row id={id} className={`${ITEM_CLASS} font-medium`} />
                  <span className="sr-only">{inSidebar.length} layers</span>
                </SortableListsTarget>
              ) : GROUPS.includes(id) ? (
                <div key={id} className="space-y-1">
                  <Row id={id} className={`${ITEM_CLASS} font-medium`} />
                  <SortableListsGroup
                    value={id}
                    className="ms-5 min-h-7 space-y-1 rounded-e-md border-s border-border ps-2 data-[over]:border-primary/50 data-[over]:bg-primary/5"
                  >
                    {(lists[id] ?? []).map((child) => (
                      <Row key={child} id={child} />
                    ))}
                  </SortableListsGroup>
                </div>
              ) : (
                <Row key={id} id={id} />
              ),
            )}
          </SortableListsGroup>
        )}
      </SortableLists>
      <p className="text-sm text-muted-foreground" data-testid="last-move">
        {last || 'Nothing moved yet.'}
      </p>
    </div>
  );
}

function Pool() {
  const [value, setValue] = useState<SortableListsValue>({
    todo: ['brief', 'layout', 'photos'],
    done: ['proof'],
  });
  return (
    <SortableLists
      value={value}
      onValueChange={setValue}
      // The pool only gives: nothing new goes in, and it keeps its order.
      accepts={(key, list) => list === 'done' || value.todo.includes(key)}
      isListFixed={(list) => list === 'todo'}
      itemLabel={(key) => NAMES[key]}
      listLabel={(list) => NAMES[list]}
      className="grid max-w-lg grid-cols-2 gap-4"
    >
      {({ lists }) =>
        Object.keys(value).map((list) => (
          <div key={list} className="space-y-2">
            <p className="text-sm font-medium">{list === 'todo' ? 'Pool' : 'Rundown'}</p>
            <SortableListsGroup
              value={list}
              className="min-h-24 space-y-1 rounded-md border border-dashed border-border p-1 data-[over]:border-primary/50 data-[over]:bg-primary/5"
            >
              {(lists[list] ?? []).map((id) => (
                <Row key={id} id={id} />
              ))}
            </SortableListsGroup>
          </div>
        ))
      }
    </SortableLists>
  );
}

function Disabled() {
  return (
    <SortableLists
      defaultValue={{ todo: ['brief', 'layout'], done: ['proof'] }}
      disabled
      className="grid max-w-lg grid-cols-2 gap-4"
    >
      {({ lists }) =>
        Object.keys(lists).map((list) => (
          <SortableListsGroup key={list} value={list} className="space-y-1">
            {(lists[list] ?? []).map((id) => (
              <Row key={id} id={id} />
            ))}
          </SortableListsGroup>
        ))
      }
    </SortableLists>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Sortable Lists',
  description:
    'Several lists reordered and moved between by dragging a handle or with the keyboard: Space or Enter picks an item up, Up and Down move it in its list, Left and Right take it to the next list, Space or Enter drops it and Escape puts it back. Each step is announced.',
  covers: ['SortableLists', 'SortableListsGroup', 'SortableListsTarget', 'SortableListsItem', 'SortableListsHandle'],
  stories: [
    { name: 'Two lists', render: TwoLists },
    {
      name: 'Lists inside items',
      description:
        'Header and Footer are groups with a list of their own under them, and Sidebar is a collapsed group: a target to drop on. `accepts` keeps a group out of another group.',
      render: Nested,
    },
    {
      name: 'A list that keeps its order',
      description:
        '`isListFixed` makes the left list a pool: its items are not reordered, and one that comes back takes its old place. `accepts` keeps the right list\'s own items out of it.',
      render: Pool,
    },
    { name: 'Disabled', render: Disabled },
  ],
});
