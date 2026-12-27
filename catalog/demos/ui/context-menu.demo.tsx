import { useState } from 'react';
import { Copy, Download, FolderInput, Pencil, Share2, Trash2 } from 'lucide-react';
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from '@publikit/ui';
import { defineDemo, placeholderImage } from '../../kit';

const areaClassName =
  'flex h-32 max-w-sm items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground';

function Basic() {
  const [last, setLast] = useState('none');
  return (
    <div className="space-y-2">
      <ContextMenu onAction={setLast}>
        <ContextMenuTrigger className={areaClassName}>Right-click or long-press here</ContextMenuTrigger>
        <ContextMenuContent className="w-56">
          <ContextMenuGroup>
            <ContextMenuLabel>council-vote.jpg</ContextMenuLabel>
            <ContextMenuItem value="rename">
              <Pencil />
              Rename
              <ContextMenuShortcut>F2</ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuItem value="copy">
              <Copy />
              Copy
              <ContextMenuShortcut>⌘C</ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuItem value="download" disabled>
              <Download />
              Download (disabled)
            </ContextMenuItem>
          </ContextMenuGroup>
          <ContextMenuSeparator />
          <ContextMenuSub>
            <ContextMenuSubTrigger>
              <FolderInput />
              Move to
            </ContextMenuSubTrigger>
            <ContextMenuSubContent>
              <ContextMenuItem value="move-photos">Photos</ContextMenuItem>
              <ContextMenuItem value="move-archive">Archive</ContextMenuItem>
              <ContextMenuSub>
                <ContextMenuSubTrigger>Shared</ContextMenuSubTrigger>
                <ContextMenuSubContent>
                  <ContextMenuItem value="move-city">City desk</ContextMenuItem>
                  <ContextMenuItem value="move-sports">Sports desk</ContextMenuItem>
                </ContextMenuSubContent>
              </ContextMenuSub>
            </ContextMenuSubContent>
          </ContextMenuSub>
          <ContextMenuItem value="share">
            <Share2 />
            Share
          </ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem value="delete" destructive>
            <Trash2 />
            Delete
            <ContextMenuShortcut>⌫</ContextMenuShortcut>
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      <p className="text-xs text-muted-foreground">Last action: {last}</p>
    </div>
  );
}

function CheckboxAndRadio() {
  const [showHidden, setShowHidden] = useState(false);
  const [view, setView] = useState('grid');
  return (
    <div className="space-y-2">
      <ContextMenu>
        <ContextMenuTrigger className={areaClassName}>Right-click for view options</ContextMenuTrigger>
        <ContextMenuContent className="w-52">
          <ContextMenuCheckboxItem value="hidden" checked={showHidden} onCheckedChange={setShowHidden}>
            Show hidden files
          </ContextMenuCheckboxItem>
          <ContextMenuCheckboxItem value="extensions" defaultChecked>
            Show extensions
          </ContextMenuCheckboxItem>
          <ContextMenuCheckboxItem value="sync" disabled>
            Sync (unavailable)
          </ContextMenuCheckboxItem>
          <ContextMenuSeparator />
          <ContextMenuRadioGroup value={view} onValueChange={setView}>
            <ContextMenuLabel>View as</ContextMenuLabel>
            <ContextMenuRadioItem value="grid">Grid</ContextMenuRadioItem>
            <ContextMenuRadioItem value="list">List</ContextMenuRadioItem>
            <ContextMenuRadioItem value="columns" disabled>
              Columns
            </ContextMenuRadioItem>
          </ContextMenuRadioGroup>
        </ContextMenuContent>
      </ContextMenu>
      <p className="text-xs text-muted-foreground">
        View: {view} · hidden files {showHidden ? 'shown' : 'not shown'}
      </p>
    </div>
  );
}

function Inset() {
  return (
    <ContextMenu>
      <ContextMenuTrigger className={areaClassName}>Right-click for inset items</ContextMenuTrigger>
      <ContextMenuContent className="w-52">
        <ContextMenuGroup>
          <ContextMenuLabel inset>Edit</ContextMenuLabel>
          <ContextMenuItem>
            <Copy />
            With an icon
          </ContextMenuItem>
          <ContextMenuItem inset>Inset, no icon</ContextMenuItem>
          <ContextMenuCheckboxItem value="wrap" defaultChecked>
            Checkbox (indicator column)
          </ContextMenuCheckboxItem>
          <ContextMenuRadioGroup defaultValue="a">
            <ContextMenuRadioItem value="a">
              Radio (indicator column)
            </ContextMenuRadioItem>
          </ContextMenuRadioGroup>
          <ContextMenuSub>
            <ContextMenuSubTrigger inset>Inset submenu</ContextMenuSubTrigger>
            <ContextMenuSubContent>
              <ContextMenuItem>Item</ContextMenuItem>
            </ContextMenuSubContent>
          </ContextMenuSub>
        </ContextMenuGroup>
      </ContextMenuContent>
    </ContextMenu>
  );
}

function Disabled() {
  return (
    <ContextMenu>
      <ContextMenuTrigger disabled className={areaClassName}>
        Disabled: the browser menu shows instead
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem>Unreachable</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}

const PHOTOS = ['harbour.jpg', 'market.jpg', 'stadium.jpg'] as const;

function PerItem() {
  const [log, setLog] = useState('Right-click a photo');
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-3">
        {PHOTOS.map((photo, index) => (
          <ContextMenu key={photo} onAction={(value) => setLog(`${value} → ${photo}`)}>
            <ContextMenuTrigger className="w-32 space-y-1 rounded-lg border p-1.5">
              <img
                src={placeholderImage(240, 160, photo, 180 + index * 50)}
                alt={photo}
                className="aspect-[3/2] w-full rounded-md object-cover"
              />
              <span className="block truncate px-1 text-xs">{photo}</span>
            </ContextMenuTrigger>
            <ContextMenuContent>
              <ContextMenuItem value="open">Open</ContextMenuItem>
              <ContextMenuItem value="download">
                <Download />
                Download
              </ContextMenuItem>
              <ContextMenuSeparator />
              <ContextMenuItem value="delete" destructive>
                <Trash2 />
                Delete
              </ContextMenuItem>
            </ContextMenuContent>
          </ContextMenu>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">{log}</p>
    </div>
  );
}

function OpenForReference() {
  return (
    <ContextMenu defaultOpen>
      <ContextMenuTrigger className={areaClassName}>The menu starts open</ContextMenuTrigger>
      <ContextMenuContent className="w-48">
        <ContextMenuItem>
          <Pencil />
          Rename
          <ContextMenuShortcut>F2</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuCheckboxItem value="pin" defaultChecked>
          Pinned
        </ContextMenuCheckboxItem>
        <ContextMenuSeparator />
        <ContextMenuItem destructive>
          <Trash2 />
          Delete
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Context Menu',
  description: 'A menu that opens where the user right-clicks, long-presses or presses Shift+F10.',
  covers: [
    'ContextMenu',
    'ContextMenuCheckboxItem',
    'ContextMenuContent',
    'ContextMenuGroup',
    'ContextMenuItem',
    'ContextMenuLabel',
    'ContextMenuRadioGroup',
    'ContextMenuRadioItem',
    'ContextMenuSeparator',
    'ContextMenuShortcut',
    'ContextMenuSub',
    'ContextMenuSubContent',
    'ContextMenuSubTrigger',
    'ContextMenuTrigger',
  ],
  stories: [
    {
      name: 'Basic',
      description: 'A labelled group, icons, shortcuts, a disabled item, nested submenus and a destructive item.',
      render: Basic,
    },
    { name: 'Checkbox and radio items', render: CheckboxAndRadio },
    { name: 'Inset', description: '`inset` on every part that takes it.', render: Inset },
    { name: 'Disabled trigger', render: Disabled },
    { name: 'One menu per item', render: PerItem },
    {
      name: 'Open at first',
      description: '`defaultOpen`, to see the popup without a right-click. It has no pointer position to open at.',
      onDemand: true,
      render: OpenForReference,
    },
  ],
});
