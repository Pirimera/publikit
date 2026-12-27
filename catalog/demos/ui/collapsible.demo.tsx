import { useState } from 'react';
import { ChevronsUpDown, Plus } from 'lucide-react';
import { Button, Collapsible, CollapsibleContent, CollapsibleTrigger } from '@publikit/ui';
import { defineDemo } from '../../kit';

function Basic() {
  return (
    <Collapsible className="max-w-sm space-y-2">
      <CollapsibleTrigger render={<Button variant="outline" />}>
        <Plus />
        Advanced options
      </CollapsibleTrigger>
      <CollapsibleContent className="rounded-lg border p-3 text-sm text-muted-foreground">
        Custom slug, canonical URL and the embargo date live here.
      </CollapsibleContent>
    </Collapsible>
  );
}

function PlainTrigger() {
  return (
    <Collapsible defaultOpen className="max-w-sm space-y-2">
      <CollapsibleTrigger className="text-sm font-medium underline-offset-4 hover:underline">
        Unstyled trigger (open at first)
      </CollapsibleTrigger>
      <CollapsibleContent className="text-sm text-muted-foreground">
        The trigger is a plain button; the parts bring no styling of their own.
      </CollapsibleContent>
    </Collapsible>
  );
}

function Disabled() {
  return (
    <Collapsible disabled className="max-w-sm space-y-2">
      <CollapsibleTrigger render={<Button variant="outline" />}>Disabled</CollapsibleTrigger>
      <CollapsibleContent className="text-sm text-muted-foreground">Not reachable.</CollapsibleContent>
    </Collapsible>
  );
}

function Controlled() {
  const [open, setOpen] = useState(false);
  return (
    <div className="max-w-sm space-y-3">
      <div className="flex items-center gap-2">
        <Button size="sm" variant="outline" onClick={() => setOpen((value) => !value)}>
          {open ? 'Close' : 'Open'} from outside
        </Button>
        <span className="text-xs text-muted-foreground">{open ? 'open' : 'closed'}</span>
      </div>
      <Collapsible open={open} onOpenChange={setOpen} className="rounded-lg border">
        <div className="flex items-center justify-between gap-2 p-3">
          <span className="text-sm font-medium">3 reviewers assigned</span>
          <CollapsibleTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Toggle reviewers" />}>
            <ChevronsUpDown />
          </CollapsibleTrigger>
        </div>
        <CollapsibleContent>
          <ul className="space-y-1 border-t p-3 text-sm">
            <li>Ada Yilmaz</li>
            <li>Marco Bianchi</li>
            <li>Leila Haddad</li>
          </ul>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}

function KeepMounted() {
  return (
    <Collapsible className="max-w-sm space-y-2">
      <CollapsibleTrigger render={<Button variant="outline" />}>Notes</CollapsibleTrigger>
      <CollapsibleContent keepMounted>
        <label className="grid gap-1 text-sm">
          Note
          <textarea
            className="min-h-20 rounded-md border bg-transparent p-2 text-sm"
            defaultValue="Text typed here survives closing the panel."
          />
        </label>
      </CollapsibleContent>
    </Collapsible>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Collapsible',
  description: 'One trigger that shows and hides one panel. Unstyled: the look comes from the consumer.',
  covers: ['Collapsible', 'CollapsibleTrigger', 'CollapsibleContent'],
  stories: [
    { name: 'Basic', description: 'The trigger rendered as a Button.', render: Basic },
    { name: 'Plain trigger', render: PlainTrigger },
    { name: 'Disabled', render: Disabled },
    { name: 'Controlled', description: 'An icon-only trigger inside a header row.', render: Controlled },
    { name: 'Keep mounted', description: 'The panel stays in the page while closed, so its field keeps its text.', render: KeepMounted },
  ],
});
