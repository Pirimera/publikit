import { useState } from 'react';
import { ChevronDown, Copy, LogOut, MoreHorizontal, Pencil, Settings, Share2, Trash2, User } from 'lucide-react';
import {
  Button,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@publikit/ui';
import { defineDemo } from '../../kit';

function Basic() {
  const [last, setLast] = useState('none');
  return (
    <div className="flex items-center gap-3">
      <DropdownMenu onAction={setLast}>
        <DropdownMenuTrigger render={<Button variant="outline" />}>
          Actions
          <ChevronDown />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Story</DropdownMenuLabel>
            <DropdownMenuItem value="edit" className="gap-2">
              <Pencil className="size-4" />
              Edit
              <DropdownMenuShortcut>⌘E</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem value="duplicate" className="gap-2">
              <Copy className="size-4" />
              Duplicate
              <DropdownMenuShortcut>⌘D</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem value="archive" disabled className="gap-2">
              <Settings className="size-4" />
              Archive (disabled)
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="gap-2">
              <Share2 className="size-4" />
              Share
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem value="share-link">Copy link</DropdownMenuItem>
              <DropdownMenuItem value="share-email">Email</DropdownMenuItem>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>More</DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  <DropdownMenuItem value="share-embed">Embed code</DropdownMenuItem>
                  <DropdownMenuItem value="share-qr">QR code</DropdownMenuItem>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuSeparator />
          <DropdownMenuItem value="delete" destructive className="gap-2">
            <Trash2 className="size-4" />
            Delete
            <DropdownMenuShortcut>⌫</DropdownMenuShortcut>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <span className="text-xs text-muted-foreground">Last action: {last}</span>
    </div>
  );
}

function CheckboxItems() {
  const [columns, setColumns] = useState({ author: true, section: true, updated: false });
  return (
    <div className="flex items-center gap-3">
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="outline" />}>Columns</DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-48">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Show columns</DropdownMenuLabel>
            <DropdownMenuCheckboxItem
              value="author"
              closeOnSelect={false}
              checked={columns.author}
              onCheckedChange={(checked) => setColumns((current) => ({ ...current, author: checked }))}
            >
              Author
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem
              value="section"
              closeOnSelect={false}
              checked={columns.section}
              onCheckedChange={(checked) => setColumns((current) => ({ ...current, section: checked }))}
            >
              Section
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem
              value="updated"
              closeOnSelect={false}
              checked={columns.updated}
              onCheckedChange={(checked) => setColumns((current) => ({ ...current, updated: checked }))}
            >
              Last updated
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem value="id" disabled defaultChecked>
              ID (always shown)
            </DropdownMenuCheckboxItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <span className="text-xs text-muted-foreground">
        {Object.entries(columns)
          .filter(([, shown]) => shown)
          .map(([name]) => name)
          .join(', ') || 'none'}
      </span>
    </div>
  );
}

function RadioItems() {
  const [sort, setSort] = useState('newest');
  return (
    <div className="flex items-center gap-3">
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="outline" />}>Sort</DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-48">
          <DropdownMenuRadioGroup value={sort} onValueChange={setSort}>
            <DropdownMenuLabel>Sort by</DropdownMenuLabel>
            <DropdownMenuRadioItem value="newest">Newest first</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="oldest">Oldest first</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="title">Title</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="views" disabled>
              Views (no data)
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <span className="text-xs text-muted-foreground">Sorted by {sort}</span>
    </div>
  );
}

function Inset() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" />}>View</DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-52">
        <DropdownMenuGroup>
          <DropdownMenuLabel inset>Layout</DropdownMenuLabel>
          <DropdownMenuCheckboxItem value="sidebar" defaultChecked>
            Show sidebar
          </DropdownMenuCheckboxItem>
          <DropdownMenuItem inset>Zoom in</DropdownMenuItem>
          <DropdownMenuItem inset>Zoom out</DropdownMenuItem>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger inset>Density</DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem>Comfortable</DropdownMenuItem>
              <DropdownMenuItem>Compact</DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const SIDES = ['top', 'right', 'bottom', 'left'] as const;
const ALIGNS = ['start', 'center', 'end'] as const;

function Placement() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3 py-16">
      {SIDES.map((side) => (
        <DropdownMenu key={side}>
          <DropdownMenuTrigger render={<Button variant="outline" size="sm" />}>side {side}</DropdownMenuTrigger>
          <DropdownMenuContent side={side}>
            <DropdownMenuItem>Opens on {side}</DropdownMenuItem>
            <DropdownMenuItem>Second item</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ))}
      {ALIGNS.map((align) => (
        <DropdownMenu key={align}>
          <DropdownMenuTrigger render={<Button variant="outline" size="sm" className="w-40" />}>
            align {align}
          </DropdownMenuTrigger>
          <DropdownMenuContent align={align} sideOffset={12}>
            <DropdownMenuItem>Aligned {align}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ))}
    </div>
  );
}

function TriggerStates() {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label="More actions" />}>
          <MoreHorizontal />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem>Rename</DropdownMenuItem>
          <DropdownMenuItem>Move</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu>
        <DropdownMenuTrigger disabled render={<Button variant="outline" />}>
          Disabled trigger
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Unreachable</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger render={<Button variant="outline" />}>Controlled ({open ? 'open' : 'closed'})</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>One</DropdownMenuItem>
          <DropdownMenuItem>Two</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu>
        <DropdownMenuTrigger className="text-sm underline underline-offset-4">Unstyled trigger</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>One</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

const TIME_ZONES = Array.from({ length: 30 }, (_, index) => `UTC${index - 12 >= 0 ? '+' : ''}${index - 12}:00`);

function LongContent() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="outline" />}>Time zone</DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="max-h-64">
          {TIME_ZONES.map((zone) => (
            <DropdownMenuItem key={zone}>{zone}</DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="outline" />}>Long labels</DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56">
          <DropdownMenuItem>
            Move to “Mediterranean Regional Publishing Cooperative quarterly editorial review”
          </DropdownMenuItem>
          <DropdownMenuItem>
            <span className="truncate">A truncated label that is far too long for the width of this menu</span>
            <DropdownMenuShortcut>⌘M</DropdownMenuShortcut>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function AccountMenu() {
  const [theme, setTheme] = useState('system');
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" />}>
        <User />
        Ada Yilmaz
        <ChevronDown />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            <span className="block">Ada Yilmaz</span>
            <span className="block text-xs font-normal text-muted-foreground">ada@example.com</span>
          </DropdownMenuLabel>
          <DropdownMenuItem className="gap-2" render={<a href="#profile" />}>
            <User className="size-4" />
            Profile
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-2">
            <Settings className="size-4" />
            Settings
            <DropdownMenuShortcut>⌘,</DropdownMenuShortcut>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
          <DropdownMenuLabel inset>Theme</DropdownMenuLabel>
          <DropdownMenuRadioItem value="light">Light</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark">Dark</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system">System</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="gap-2">
          <LogOut className="size-4" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Dropdown Menu',
  description: 'A menu of actions that opens from a button.',
  covers: [
    'DropdownMenu',
    'DropdownMenuCheckboxItem',
    'DropdownMenuContent',
    'DropdownMenuGroup',
    'DropdownMenuItem',
    'DropdownMenuLabel',
    'DropdownMenuRadioGroup',
    'DropdownMenuRadioItem',
    'DropdownMenuSeparator',
    'DropdownMenuShortcut',
    'DropdownMenuSub',
    'DropdownMenuSubContent',
    'DropdownMenuSubTrigger',
    'DropdownMenuTrigger',
  ],
  stories: [
    {
      name: 'Basic',
      description: 'A labelled group, icons, shortcuts, a disabled item, nested submenus and a destructive item.',
      render: Basic,
    },
    { name: 'Checkbox items', description: 'Controlled; the menu stays open while toggling.', render: CheckboxItems },
    { name: 'Radio items', render: RadioItems },
    { name: 'Inset', description: '`inset` lines plain items, labels and submenu triggers up with indicator items.', render: Inset },
    { name: 'Placement', description: 'Each `side`, then each `align` with a larger `sideOffset`.', render: Placement },
    {
      name: 'Triggers',
      description: 'Icon-only, disabled, controlled and unstyled triggers.',
      render: TriggerStates,
    },
    { name: 'Long content', description: 'A list taller than its max height, and labels wider than the menu.', render: LongContent },
    { name: 'Account menu', description: 'An item rendered as a link, a radio group and a sign-out action.', render: AccountMenu },
  ],
});
