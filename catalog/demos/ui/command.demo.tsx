import { useState } from 'react';
import { Calendar, FileText, Loader2, LogOut, Search, Settings, Upload, UserPlus, Users } from 'lucide-react';
import {
  Button,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandItemIcon,
  CommandList,
  CommandSeparator,
  CommandShortcut,
  CommandStatus,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@publikit/ui';
import { defineDemo } from '../../kit';

function Palette({ onAction }: { onAction?: (value: string) => void }) {
  return (
    <Command onAction={onAction}>
      <CommandInput aria-label="Search commands" placeholder="Type a command…" />
      <CommandEmpty>No command found.</CommandEmpty>
      <CommandList>
        <CommandGroup>
          <CommandGroupLabel>Create</CommandGroupLabel>
          <CommandItem value="new-story" shortcut="mod+n">
            <CommandItemIcon>
              <FileText />
            </CommandItemIcon>
            New story
            <CommandShortcut />
          </CommandItem>
          <CommandItem value="upload" shortcut="mod+u">
            <CommandItemIcon>
              <Upload />
            </CommandItemIcon>
            Upload files
            <CommandShortcut />
          </CommandItem>
          <CommandItem value="invite" keywords={['member', 'people']}>
            <CommandItemIcon>
              <UserPlus />
            </CommandItemIcon>
            Invite a member
          </CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup>
          <CommandGroupLabel>Go to</CommandGroupLabel>
          <CommandItem value="calendar">
            <CommandItemIcon>
              <Calendar />
            </CommandItemIcon>
            Calendar
          </CommandItem>
          <CommandItem value="teams">
            <CommandItemIcon>
              <Users />
            </CommandItemIcon>
            Teams
          </CommandItem>
          <CommandItem value="settings" shortcut="mod+,">
            <CommandItemIcon>
              <Settings />
            </CommandItemIcon>
            Settings
            <CommandShortcut />
          </CommandItem>
          <CommandItem value="billing" disabled>
            <CommandItemIcon>
              <LogOut />
            </CommandItemIcon>
            Billing (owner only)
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </Command>
  );
}

function Inline() {
  const [last, setLast] = useState('none');
  return (
    <div className="max-w-md space-y-2">
      <div className="rounded-xl border">
        <Palette onAction={setLast} />
      </div>
      <p className="text-xs text-muted-foreground">Last command: {last}</p>
    </div>
  );
}

function Empty() {
  return (
    <div className="max-w-md rounded-xl border">
      <Command defaultQuery="zzz">
        <CommandInput aria-label="Search stories" placeholder="Search stories…" />
        <CommandEmpty>No story matches “zzz”.</CommandEmpty>
        <CommandList>
          <CommandItem value="budget">Council passes the 2027 budget</CommandItem>
          <CommandItem value="storm">Storm warning for the coast</CommandItem>
        </CommandList>
      </Command>
    </div>
  );
}

function Loading() {
  return (
    <div className="max-w-md rounded-xl border">
      <Command status="loading" filter={false} defaultQuery="ada">
        <CommandInput aria-label="Search members" placeholder="Search members…" />
        <CommandStatus>
          <Loader2 className="me-2 size-4 animate-spin" aria-hidden />
          Searching…
        </CommandStatus>
        <CommandList />
      </Command>
    </div>
  );
}

function Failed() {
  return (
    <div className="max-w-md rounded-xl border">
      <Command status="error" filter={false}>
        <CommandInput aria-label="Search members" placeholder="Search members…" />
        <CommandStatus className="text-destructive">Search is unavailable. Try again.</CommandStatus>
        <CommandList />
      </Command>
    </div>
  );
}

function DisabledInput() {
  return (
    <div className="max-w-md rounded-xl border">
      <Command>
        <CommandInput aria-label="Search" placeholder="Search is turned off" disabled />
        <CommandList>
          <CommandItem value="one">Recent: Council passes the 2027 budget</CommandItem>
          <CommandItem value="two">Recent: Storm warning for the coast</CommandItem>
        </CommandList>
      </Command>
    </div>
  );
}

const STORIES = Array.from({ length: 24 }, (_, index) => `Story ${index + 1}: a headline long enough to need more room than the list is wide`);

function LongList() {
  return (
    <div className="max-w-xs rounded-xl border">
      <Command>
        <CommandInput aria-label="Search stories" placeholder="Search stories…" />
        <CommandEmpty>No story found.</CommandEmpty>
        <CommandList>
          {STORIES.map((story, index) => (
            <CommandItem key={story} value={`story-${index + 1}`}>
              <span className="truncate">{story}</span>
            </CommandItem>
          ))}
        </CommandList>
      </Command>
    </div>
  );
}

function InADialog() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" />}>
        <Search />
        Open command palette
      </DialogTrigger>
      <DialogContent showCloseButton={false} className="max-w-md p-0">
        <DialogTitle className="sr-only">Command palette</DialogTitle>
        <DialogDescription className="sr-only">Search for a command to run.</DialogDescription>
        <Palette onAction={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Command',
  description: 'A searchable list of commands: type to filter, arrow keys to move, Enter to run.',
  covers: [
    'Command',
    'CommandEmpty',
    'CommandGroup',
    'CommandGroupLabel',
    'CommandInput',
    'CommandItem',
    'CommandItemIcon',
    'CommandList',
    'CommandSeparator',
    'CommandShortcut',
    'CommandStatus',
  ],
  stories: [
    {
      name: 'Inline',
      description: 'Groups, icons, shortcuts, a separator and a disabled command. “member” also finds Invite.',
      render: Inline,
    },
    { name: 'Empty', description: 'A query that matches nothing.', render: Empty },
    { name: 'Loading', description: '`status="loading"` with a `CommandStatus`.', render: Loading },
    { name: 'Failed', description: '`status="error"`.', render: Failed },
    { name: 'Disabled input', render: DisabledInput },
    { name: 'Long list', description: 'The list scrolls at its max height; long labels truncate.', render: LongList },
    { name: 'In a dialog', description: 'The usual command palette.', render: InADialog },
  ],
});
