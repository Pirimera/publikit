import { useState } from 'react';
import { Bold, Copy, Info, Italic, Save, Underline } from 'lucide-react';
import { Button, Tooltip, TooltipArrow, TooltipContent, TooltipShortcut, TooltipTrigger } from '@publikit/ui';
import { defineDemo } from '../../kit';

const SIDES = ['top', 'right', 'bottom', 'left'] as const;
const ALIGNS = ['start', 'center', 'end'] as const;

function Basic() {
  return (
    <Tooltip>
      <TooltipTrigger render={<Button variant="outline" />}>Hover or focus me</TooltipTrigger>
      <TooltipContent>Opens after a short delay</TooltipContent>
    </Tooltip>
  );
}

function IconButton() {
  return (
    <Tooltip>
      <TooltipTrigger render={<Button variant="outline" size="icon" aria-label="Copy link" />}>
        <Copy />
      </TooltipTrigger>
      <TooltipContent>Copy link</TooltipContent>
    </Tooltip>
  );
}

function Sides() {
  return (
    <div className="grid w-fit grid-cols-2">
      {SIDES.map((side) => (
        <div key={side} className="flex h-28 w-96 items-center justify-center">
          <Tooltip defaultOpen>
            <TooltipTrigger render={<Button variant="outline" />}>{side}</TooltipTrigger>
            <TooltipContent side={side}>Opens on the {side}</TooltipContent>
          </Tooltip>
        </div>
      ))}
    </div>
  );
}

function Alignment() {
  return (
    <div className="flex flex-wrap items-center gap-3 pb-10">
      {ALIGNS.map((align) => (
        <Tooltip key={align} defaultOpen>
          <TooltipTrigger render={<Button variant="outline" className="w-40" />}>align {align}</TooltipTrigger>
          <TooltipContent side="bottom" align={align}>
            {align}
          </TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
}

function WithArrow() {
  return (
    <div className="grid w-fit grid-cols-2">
      {SIDES.map((side) => (
        <div key={side} className="flex h-28 w-96 items-center justify-center">
          <Tooltip defaultOpen>
            <TooltipTrigger render={<Button variant="outline" />}>{side}</TooltipTrigger>
            <TooltipContent side={side} sideOffset={8}>
              <TooltipArrow />
              Arrow on the {side}
            </TooltipContent>
          </Tooltip>
        </div>
      ))}
    </div>
  );
}

function WithShortcut() {
  return (
    <div className="flex flex-wrap items-center gap-3 px-12 pb-10">
      <Tooltip shortcut="mod+s" defaultOpen>
        <TooltipTrigger render={<Button variant="outline" />}>
          <Save />
          Save
        </TooltipTrigger>
        <TooltipContent side="bottom">
          Save changes
          <TooltipShortcut />
        </TooltipContent>
      </Tooltip>
      <Tooltip shortcut="mod+shift+c">
        <TooltipTrigger render={<Button variant="outline" size="icon" aria-label="Copy link" />}>
          <Copy />
        </TooltipTrigger>
        <TooltipContent side="bottom">
          Copy link
          <TooltipShortcut />
        </TooltipContent>
      </Tooltip>
    </div>
  );
}

function Delays() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Tooltip delay={0}>
        <TooltipTrigger render={<Button variant="outline" />}>No delay</TooltipTrigger>
        <TooltipContent>Opens at once</TooltipContent>
      </Tooltip>
      <Tooltip delay={800} closeDelay={300}>
        <TooltipTrigger render={<Button variant="outline" />}>Slow</TooltipTrigger>
        <TooltipContent>Opens after 800 ms, closes after 300 ms</TooltipContent>
      </Tooltip>
      <Tooltip disabled>
        <TooltipTrigger render={<Button variant="outline" />}>Tooltip disabled</TooltipTrigger>
        <TooltipContent>Never shown</TooltipContent>
      </Tooltip>
    </div>
  );
}

function Controlled() {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-3 pb-10">
      <Tooltip open={open} onOpenChange={setOpen}>
        <TooltipTrigger render={<Button variant="outline" />}>Target</TooltipTrigger>
        <TooltipContent side="bottom">Controlled from outside</TooltipContent>
      </Tooltip>
      <Button variant="ghost" onClick={() => setOpen((current) => !current)}>
        {open ? 'Hide tooltip' : 'Show tooltip'}
      </Button>
    </div>
  );
}

function LongContent() {
  return (
    <div className="pb-24">
      <Tooltip defaultOpen>
        <TooltipTrigger render={<Button variant="outline" />}>Retention policy</TooltipTrigger>
        <TooltipContent side="bottom" align="start" className="max-w-xs">
          Items in the trash are kept for 30 days, after which they are removed for every member of the workspace and
          can no longer be restored.
        </TooltipContent>
      </Tooltip>
    </div>
  );
}

function OnDisabledButton() {
  return (
    <Tooltip>
      <TooltipTrigger render={<Button variant="outline" disabled focusableWhenDisabled />}>Publish</TooltipTrigger>
      <TooltipContent>Add a title before publishing</TooltipContent>
    </Tooltip>
  );
}

function InfoButton() {
  return (
    <div className="flex items-center gap-1.5 text-sm">
      Monthly active readers
      <Tooltip toggleable>
        <TooltipTrigger render={<Button variant="ghost" size="icon-xs" aria-label="About this metric" />}>
          <Info />
        </TooltipTrigger>
        <TooltipContent className="max-w-xs">Readers with at least one session in the last 30 days.</TooltipContent>
      </Tooltip>
    </div>
  );
}

const FORMAT_ACTIONS = [
  { label: 'Bold', shortcut: 'mod+b', icon: Bold },
  { label: 'Italic', shortcut: 'mod+i', icon: Italic },
  { label: 'Underline', shortcut: 'mod+u', icon: Underline },
] as const;

function Toolbar() {
  return (
    <div className="flex w-fit items-center gap-1 rounded-lg border p-1">
      {FORMAT_ACTIONS.map(({ label, shortcut, icon: Icon }) => (
        <Tooltip key={label} shortcut={shortcut}>
          <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label={label} />}>
            <Icon />
          </TooltipTrigger>
          <TooltipContent side="bottom">
            {label}
            <TooltipShortcut />
          </TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Tooltip',
  description: 'A short hint for a control, shown on hover and on keyboard focus. Text only: nothing inside is reachable.',
  covers: ['Tooltip', 'TooltipTrigger', 'TooltipContent', 'TooltipArrow', 'TooltipShortcut'],
  stories: [
    { name: 'Basic', render: Basic },
    { name: 'Icon button', description: 'The button keeps its own name; the tooltip repeats it.', render: IconButton },
    { name: 'Sides', description: 'Open from the start, to show placement.', render: Sides },
    { name: 'Alignment', render: Alignment },
    { name: 'With arrow', render: WithArrow },
    { name: 'With shortcut', description: '`shortcut` on the tooltip, shown by `TooltipShortcut`; `mod` is ⌘ or Ctrl.', render: WithShortcut },
    { name: 'Delays and disabled', render: Delays },
    { name: 'Controlled', render: Controlled },
    { name: 'Long content', render: LongContent },
    {
      name: 'On a disabled button',
      description: '`focusableWhenDisabled` keeps the button reachable, so the tooltip can say why it is disabled.',
      render: OnDisabledButton,
    },
    { name: 'Info button', description: '`toggleable`: a press opens it too, for touch screens.', render: InfoButton },
    { name: 'Toolbar', description: 'Once one tooltip has shown, its neighbours open at once.', render: Toolbar },
  ],
});
