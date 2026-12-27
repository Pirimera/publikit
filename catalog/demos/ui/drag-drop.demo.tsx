import { useState } from 'react';
import { File, Folder } from 'lucide-react';
import { DragDrop, DragDropItem, DragDropTarget, ScrollArea, Switch } from '@publikit/ui';
import { defineDemo } from '../../kit';

const FOLDERS = ['Archive', 'Drafts', 'Shared'];
const FILES = ['Budget.xlsx', 'Cover.png', 'Notes.md', 'Plan.pdf'];

const ITEM_CLASS =
  'flex cursor-grab items-center gap-2 rounded-md px-2 py-1.5 text-sm active:cursor-grabbing data-[dragging]:opacity-50 data-[drag-preview]:w-auto! data-[drag-preview]:border! data-[drag-preview]:border-border! data-[drag-preview]:bg-background! data-[drag-preview]:shadow-md data-[drag-count]:after:rounded-full data-[drag-count]:after:bg-primary data-[drag-count]:after:px-1.5 data-[drag-count]:after:text-xs data-[drag-count]:after:text-primary-foreground data-[drag-count]:after:content-[attr(data-drag-count)]';
const TARGET_CLASS =
  'flex items-center gap-2 rounded-md border border-border px-2 py-1.5 text-sm data-[over]:bg-primary/10 data-[over]:ring-1 data-[over]:ring-primary/40';

function FileRow({ name }: { name: string }) {
  return (
    <DragDropItem value={name} className={ITEM_CLASS}>
      <File className="size-4 text-muted-foreground" aria-hidden />
      {name}
    </DragDropItem>
  );
}

function FolderRow({ name, count }: { name: string; count: number }) {
  return (
    <DragDropTarget value={name} className={TARGET_CLASS}>
      <Folder className="size-4 text-primary" aria-hidden />
      <span className="flex-1">{name}</span>
      <span className="text-xs tabular-nums text-muted-foreground">{count}</span>
    </DragDropTarget>
  );
}

function useFolders(files: string[]) {
  const [loose, setLoose] = useState(files);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const put = (names: string[], folder: string) => {
    setLoose((previous) => previous.filter((name) => !names.includes(name)));
    setCounts((previous) => ({ ...previous, [folder]: (previous[folder] ?? 0) + names.length }));
  };
  return { loose, counts, put };
}

function Basic() {
  const { loose, counts, put } = useFolders(FILES);
  return (
    <DragDrop onDrop={({ item, target }) => put([item], target)} className="grid max-w-md grid-cols-2 gap-4">
      <div className="space-y-1">
        {loose.map((name) => (
          <FileRow key={name} name={name} />
        ))}
      </div>
      <div className="space-y-1">
        {FOLDERS.map((name) => (
          <FolderRow key={name} name={name} count={counts[name] ?? 0} />
        ))}
      </div>
    </DragDrop>
  );
}

function Selection() {
  const { loose, counts, put } = useFolders(FILES);
  const selected = loose.slice(0, 3);
  return (
    <DragDrop
      itemCount={(item) => (selected.includes(item) ? selected.length : 1)}
      onDrop={({ item, target }) => put(selected.includes(item) ? selected : [item], target)}
      className="grid max-w-md grid-cols-2 gap-4"
    >
      <div className="space-y-1">
        {loose.map((name) => (
          <div key={name} className={selected.includes(name) ? 'rounded-md bg-muted' : undefined}>
            <FileRow name={name} />
          </div>
        ))}
      </div>
      <div className="space-y-1">
        {FOLDERS.map((name) => (
          <FolderRow key={name} name={name} count={counts[name] ?? 0} />
        ))}
      </div>
    </DragDrop>
  );
}

function Refusing() {
  const { loose, counts, put } = useFolders(FILES);
  return (
    <DragDrop
      canDrop={(_item, target) => target !== 'Shared'}
      onDrop={({ item, target }) => put([item], target)}
      className="grid max-w-md grid-cols-2 gap-4"
    >
      <div className="space-y-1">
        {loose.map((name) => (
          <FileRow key={name} name={name} />
        ))}
      </div>
      <div className="space-y-1">
        {FOLDERS.map((name) => (
          <FolderRow key={name} name={name} count={counts[name] ?? 0} />
        ))}
      </div>
    </DragDrop>
  );
}

const MANY = Array.from({ length: 30 }, (_, index) => `Folder ${index + 1}`);

function Scrolling() {
  const { loose, counts, put } = useFolders(FILES);
  return (
    <DragDrop onDrop={({ item, target }) => put([item], target)} className="grid max-w-md grid-cols-2 gap-4">
      <div className="space-y-1">
        {loose.map((name) => (
          <FileRow key={name} name={name} />
        ))}
      </div>
      <ScrollArea className="h-56 rounded-md border border-border">
        <div className="space-y-1 p-2">
          {MANY.map((name) => (
            <FolderRow key={name} name={name} count={counts[name] ?? 0} />
          ))}
        </div>
      </ScrollArea>
    </DragDrop>
  );
}

function Disabled() {
  const [locked, setLocked] = useState(true);
  const { loose, counts, put } = useFolders(FILES);
  return (
    <div className="max-w-md space-y-3">
      <label className="flex items-center gap-2 text-sm">
        <Switch checked={locked} onCheckedChange={setLocked} />
        Locked
      </label>
      <DragDrop
        disabled={locked}
        onDrop={({ item, target }) => put([item], target)}
        className="grid grid-cols-2 gap-4"
      >
        <div className="space-y-1">
          {loose.map((name) => (
            <FileRow key={name} name={name} />
          ))}
        </div>
        <div className="space-y-1">
          {FOLDERS.map((name) => (
            <FolderRow key={name} name={name} count={counts[name] ?? 0} />
          ))}
        </div>
      </DragDrop>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Drag and Drop',
  description:
    'Items dragged onto targets with a pointer, like files onto a folder. A copy follows the pointer, the target under it is marked, Escape lets go without dropping. There is no keyboard path: offer the same move from a menu.',
  covers: ['DragDrop', 'DragDropItem', 'DragDropTarget'],
  stories: [
    { name: 'Basic', render: Basic },
    {
      name: 'A selection',
      description: 'The first three files are selected: dragging one of them moves all three, and the copy says how many.',
      render: Selection,
    },
    {
      name: 'A target that refuses',
      description: '`canDrop` keeps Shared from taking anything: it is never marked and a drop on it does nothing.',
      render: Refusing,
    },
    {
      name: 'Scrolling targets',
      description: 'The list scrolls while the pointer is near its top or bottom edge.',
      render: Scrolling,
    },
    { name: 'Disabled', render: Disabled },
  ],
});
