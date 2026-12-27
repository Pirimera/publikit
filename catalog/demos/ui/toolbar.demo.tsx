import { useState } from 'react';
import {
  Bold,
  ChevronDown,
  Clipboard,
  Copy,
  Italic,
  Link,
  MousePointer2,
  Pencil,
  Redo2,
  Scissors,
  Square,
  Trash2,
  Type,
  Underline,
  Undo2,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Toggle,
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
  ToolbarSeparator,
} from '@publikit/ui';
import { defineDemo } from '../../kit';

const MARKS = [
  { label: 'Bold', icon: Bold },
  { label: 'Italic', icon: Italic },
  { label: 'Underline', icon: Underline },
] as const;

const CLIPBOARD = [
  { label: 'Cut', icon: Scissors },
  { label: 'Copy', icon: Copy },
  { label: 'Paste', icon: Clipboard },
] as const;

const TOOLS = [
  { label: 'Select', icon: MousePointer2 },
  { label: 'Draw', icon: Pencil },
  { label: 'Rectangle', icon: Square },
  { label: 'Text', icon: Type },
] as const;

const FRAME = 'w-fit rounded-lg border p-1';

function Formatting() {
  const [last, setLast] = useState('none');
  return (
    <div className="space-y-3">
      <Toolbar aria-label="Formatting" className={FRAME}>
        {MARKS.map(({ label, icon: Icon }) => (
          <Toggle
            key={label}
            size="sm"
            aria-label={label}
            onPressedChange={(pressed) => setLast(`${label} ${pressed ? 'on' : 'off'}`)}
          >
            <Icon />
          </Toggle>
        ))}
        <ToolbarSeparator />
        <ToolbarButton aria-label="Insert link" onClick={() => setLast('Insert link')}>
          <Link aria-hidden="true" />
        </ToolbarButton>
      </Toolbar>
      <p className="text-sm text-muted-foreground">Last action: {last}</p>
    </div>
  );
}

function Groups() {
  return (
    <Toolbar aria-label="Edit" className={FRAME}>
      <ToolbarGroup aria-label="Clipboard">
        {CLIPBOARD.map(({ label, icon: Icon }) => (
          <ToolbarButton key={label} aria-label={label}>
            <Icon aria-hidden="true" />
          </ToolbarButton>
        ))}
      </ToolbarGroup>
      <ToolbarSeparator />
      <ToolbarGroup disabled aria-label="History">
        <ToolbarButton aria-label="Undo">
          <Undo2 aria-hidden="true" />
        </ToolbarButton>
        <ToolbarButton aria-label="Redo">
          <Redo2 aria-hidden="true" />
        </ToolbarButton>
      </ToolbarGroup>
    </Toolbar>
  );
}

function WithMenu() {
  const [last, setLast] = useState('none');
  return (
    <div className="space-y-3">
      <Toolbar aria-label="Document" className={FRAME}>
        <ToolbarButton onClick={() => setLast('Saved')}>Save</ToolbarButton>
        <DropdownMenu onAction={(value) => setLast(`Shared by ${value}`)}>
          <DropdownMenuTrigger render={<ToolbarButton />}>
            Share
            <ChevronDown aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem value="email">Email</DropdownMenuItem>
            <DropdownMenuItem value="link">Copy link</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <ToolbarButton onClick={() => setLast('Printed')}>Print</ToolbarButton>
      </Toolbar>
      <p className="text-sm text-muted-foreground">Last action: {last}</p>
    </div>
  );
}

function Vertical() {
  return (
    <Toolbar orientation="vertical" aria-label="Canvas tools" className={FRAME}>
      {TOOLS.map(({ label, icon: Icon }) => (
        <ToolbarButton key={label} aria-label={label}>
          <Icon aria-hidden="true" />
        </ToolbarButton>
      ))}
      <ToolbarSeparator />
      <ToolbarButton aria-label="Delete">
        <Trash2 aria-hidden="true" />
      </ToolbarButton>
    </Toolbar>
  );
}

function Disabled() {
  return (
    <div className="flex flex-wrap items-center gap-6">
      <Toolbar disabled aria-label="Message (disabled)" className={FRAME}>
        <ToolbarButton>Reply</ToolbarButton>
        <ToolbarButton>Forward</ToolbarButton>
        <ToolbarButton>Archive</ToolbarButton>
      </Toolbar>
      <Toolbar aria-label="Message (one item disabled)" className={FRAME}>
        <ToolbarButton>Reply</ToolbarButton>
        <ToolbarButton disabled>Forward</ToolbarButton>
        <ToolbarButton disabled focusableWhenDisabled={false}>
          Archive
        </ToolbarButton>
      </Toolbar>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Toolbar',
  description:
    'One tab stop for a row of controls: Tab enters it once and the arrow keys move between its buttons, toggles and menus.',
  covers: ['Toolbar', 'ToolbarButton', 'ToolbarGroup', 'ToolbarSeparator'],
  stories: [
    {
      name: 'Formatting',
      description: 'A `Toggle` joins the toolbar on its own; plain actions are `ToolbarButton`s.',
      render: Formatting,
    },
    {
      name: 'Groups',
      description: '`ToolbarGroup` names related controls. A disabled group keeps its items focusable with `aria-disabled`.',
      render: Groups,
    },
    {
      name: 'With a menu',
      description: 'A menu trigger joins through `ToolbarButton`. Down opens the menu; Left and Right keep moving along the toolbar.',
      render: WithMenu,
    },
    { name: 'Vertical', description: 'Up and Down move between the items, and the separator turns.', render: Vertical },
    {
      name: 'Disabled',
      description: 'A disabled item stays reachable with the arrow keys; `focusableWhenDisabled={false}` skips it instead.',
      render: Disabled,
    },
  ],
});
