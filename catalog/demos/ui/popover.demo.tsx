import { useState } from 'react';
import { Settings2, X } from 'lucide-react';
import {
  Button,
  Input,
  Label,
  Popover,
  PopoverArrow,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from '@publikit/ui';
import { defineDemo } from '../../kit';

const SIDES = ['top', 'right', 'bottom', 'left'] as const;
const ALIGNS = ['start', 'center', 'end'] as const;

function Basic() {
  return (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" />}>Share</PopoverTrigger>
      <PopoverContent>
        <PopoverArrow />
        <PopoverTitle>Share this document</PopoverTitle>
        <PopoverDescription className="mt-1">Anyone with the link can view it.</PopoverDescription>
        <PopoverClose render={<Button size="sm" className="mt-3" />}>Done</PopoverClose>
      </PopoverContent>
    </Popover>
  );
}

function Placement() {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        {SIDES.map((side) => (
          <Popover key={side}>
            <PopoverTrigger render={<Button variant="outline" size="sm" />}>side: {side}</PopoverTrigger>
            <PopoverContent side={side} aria-label={`Popover on the ${side}`} className="w-48 text-sm">
              Opens on the {side}.
            </PopoverContent>
          </Popover>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        {ALIGNS.map((align) => (
          <Popover key={align}>
            <PopoverTrigger render={<Button variant="outline" size="sm" />}>align: {align}</PopoverTrigger>
            <PopoverContent align={align} aria-label={`Popover aligned to the ${align}`} className="w-48 text-sm">
              Lines up with the {align} of the button.
            </PopoverContent>
          </Popover>
        ))}
      </div>
    </div>
  );
}

function Triggers() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Popover>
        <PopoverTrigger render={<Button variant="outline" size="icon" aria-label="Display settings" />}>
          <Settings2 />
        </PopoverTrigger>
        <PopoverContent aria-label="Display settings" className="text-sm">
          Icon-only trigger.
        </PopoverContent>
      </Popover>
      <Popover openOnHover delay={150}>
        <PopoverTrigger render={<Button variant="outline" />}>Opens on hover</PopoverTrigger>
        <PopoverContent aria-label="Hover popover" className="text-sm">
          Pressing the button opens it too.
        </PopoverContent>
      </Popover>
      <Popover>
        <PopoverTrigger disabled render={<Button variant="outline" />}>
          Disabled
        </PopoverTrigger>
        <PopoverContent aria-label="Never shown">Never shown.</PopoverContent>
      </Popover>
      <Popover>
        <PopoverTrigger className="text-sm underline underline-offset-4">Plain trigger</PopoverTrigger>
        <PopoverContent aria-label="Plain trigger popover" className="text-sm">
          `PopoverTrigger` without `render` is an unstyled button.
        </PopoverContent>
      </Popover>
    </div>
  );
}

function LongContent() {
  return (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" />}>Release notes</PopoverTrigger>
      <PopoverContent aria-label="Release notes" className="text-sm">
        <p className="font-medium">What changed in the December release</p>
        <p className="mt-2 text-muted-foreground">
          The editor now keeps a version for every publish, the calendar shows shifts from other offices in your
          organization, and wire items can be assigned straight from the feed. Averyveryverylongunbrokenwordthatdoesnotfit.
        </p>
      </PopoverContent>
    </Popover>
  );
}

function Controlled() {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex items-center gap-3">
      <Popover open={open} onOpenChange={(next) => setOpen(next)}>
        <PopoverTrigger render={<Button variant="outline" />}>Filters</PopoverTrigger>
        <PopoverContent aria-label="Filters" className="relative text-sm">
          <PopoverClose render={<Button variant="ghost" size="icon-xs" className="absolute end-2 top-2" aria-label="Close" />}>
            <X />
          </PopoverClose>
          <p className="pe-8">Controlled with `open` and `onOpenChange`.</p>
        </PopoverContent>
      </Popover>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
        Open from outside
      </Button>
      <span className="text-sm text-muted-foreground">open: {String(open)}</span>
    </div>
  );
}

function EditForm() {
  const [name, setName] = useState('North desk');
  const [draft, setDraft] = useState(name);
  const [open, setOpen] = useState(false);
  return (
    <div className="flex items-center gap-3 text-sm">
      <span>
        Office name: <span className="font-medium">{name}</span>
      </span>
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (next) {
            setDraft(name);
          }
        }}
      >
        <PopoverTrigger render={<Button variant="outline" size="sm" />}>Rename</PopoverTrigger>
        <PopoverContent align="start" aria-label="Rename office">
          <form
            className="grid gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              setName(draft.trim() || name);
              setOpen(false);
            }}
          >
            <div className="grid gap-2">
              <Label htmlFor="popover-office-name">Office name</Label>
              <Input id="popover-office-name" value={draft} onValueChange={(value) => setDraft(value)} />
            </div>
            <div className="flex justify-end gap-2">
              <PopoverClose render={<Button type="button" variant="ghost" size="sm" />}>Cancel</PopoverClose>
              <Button type="submit" size="sm">
                Save
              </Button>
            </div>
          </form>
        </PopoverContent>
      </Popover>
    </div>
  );
}

function OpenByDefault() {
  return (
    <div className="p-6">
      <Popover defaultOpen>
        <PopoverTrigger render={<Button variant="outline" />}>Share</PopoverTrigger>
        <PopoverContent align="start" aria-label="Share this document">
          <p className="text-sm font-medium">Share this document</p>
          <p className="mt-1 text-sm text-muted-foreground">Anyone with the link can view it.</p>
          <PopoverClose render={<Button size="sm" className="mt-3" />}>Done</PopoverClose>
        </PopoverContent>
      </Popover>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Popover',
  description: 'Content that opens from a button press and stays until dismissed: a small form, settings, details.',
  covers: ['Popover', 'PopoverClose', 'PopoverTrigger', 'PopoverContent', 'PopoverTitle', 'PopoverDescription', 'PopoverArrow'],
  stories: [
    { name: 'Basic', description: '`PopoverTitle` names the popover; `PopoverArrow` points at the trigger.', render: Basic },
    { name: 'Placement', description: 'Each `side`, then each `align`.', render: Placement },
    { name: 'Triggers', description: 'Icon-only, open on hover, disabled, and the unstyled trigger.', render: Triggers },
    { name: 'Long content', render: LongContent },
    { name: 'Controlled', description: 'With an icon-only `PopoverClose`.', render: Controlled },
    { name: 'Edit form', render: EditForm },
    {
      name: 'Open by default',
      description: '`defaultOpen`, so the content is visible without a press.',
      onDemand: true,
      render: OpenByDefault,
    },
  ],
});
