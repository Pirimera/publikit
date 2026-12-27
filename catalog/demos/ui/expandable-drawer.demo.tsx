import { useRef, useState } from 'react';
import { Bell, Plus, Trash2 } from 'lucide-react';
import { Button, DrawerSection, ExpandableDrawer, Input, Pill, Textarea, useDrawerShortcut } from '@publikit/ui';
import { defineDemo } from '../../kit';

function Page({ onOpen, note }: { onOpen: () => void; note: string }) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{note}</p>
      <Button variant="outline" onClick={onOpen}>
        Open drawer
      </Button>
    </div>
  );
}

function Details() {
  return (
    <div className="flex flex-col gap-6 p-5">
      <DrawerSection title="Details" hint="Required">
        <div className="space-y-1.5">
          <label htmlFor="drawer-demo-title" className="text-sm font-medium">
            Title
          </label>
          <Input id="drawer-demo-title" defaultValue="Spring campaign brief" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="drawer-demo-notes" className="text-sm font-medium">
            Notes
          </label>
          <Textarea id="drawer-demo-notes" rows={3} defaultValue="Draft the outline and share it with the design team." />
        </div>
      </DrawerSection>
      <DrawerSection
        title="Subtasks"
        hint="2 of 5"
        action={
          <Button variant="ghost" size="xs">
            <Plus />
            Add
          </Button>
        }
      >
        <ul className="space-y-2 text-sm text-muted-foreground">
          {['Collect references', 'Write the outline', 'Review with design', 'Book the studio', 'Send for approval'].map((item) => (
            <li key={item} className="rounded-md border border-border px-3 py-2">
              {item}
            </li>
          ))}
        </ul>
      </DrawerSection>
    </div>
  );
}

function ActivityAside() {
  return (
    <div className="p-5">
      <DrawerSection title="Activity">
        <ul className="space-y-3 text-sm text-muted-foreground">
          <li>Maya created the task.</li>
          <li>Jonas changed the due date to May 22.</li>
          <li>Aylin attached two files.</li>
        </ul>
      </DrawerSection>
    </div>
  );
}

function Basic() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Page onOpen={() => setOpen(true)} note="A side panel that can grow to the full width. The expand choice is remembered under `storageKey`." />
      <ExpandableDrawer open={open} onOpenChange={setOpen} title="Task details" storageKey="publikit:example:expandable-drawer:basic">
        <Details />
      </ExpandableDrawer>
    </>
  );
}

function Shortcut() {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  useDrawerShortcut('e', open ? () => setExpanded(value => !value) : undefined, { contentRef });
  return (
    <>
      <Page onOpen={() => setOpen(true)} note="Press E inside the panel to toggle its width. Text fields keep the key." />
      <ExpandableDrawer
        open={open}
        onOpenChange={setOpen}
        title="Task details"
        storageKey="publikit:example:expandable-drawer:shortcut"
        contentRef={contentRef}
        expanded={expanded}
        onExpandedChange={setExpanded}
      >
        <Details />
      </ExpandableDrawer>
    </>
  );
}

function FullChrome() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Page onOpen={() => setOpen(true)} note="A visible title, header content, actions on both sides of the expand control, and a footer." />
      <ExpandableDrawer
        open={open}
        onOpenChange={setOpen}
        title="Spring campaign brief with a long title that wraps onto a second line"
        titleSrOnly={false}
        storageKey="publikit:example:expandable-drawer:chrome"
        headerContent={
          <div className="flex items-center gap-2">
            <Pill variant="secondary">In progress</Pill>
            <span className="text-xs text-muted-foreground">Due May 22</span>
          </div>
        }
        headerActions={
          <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Watch">
            <Bell className="h-4 w-4" />
          </Button>
        }
        headerEndActions={
          <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Delete">
            <Trash2 className="h-4 w-4" />
          </Button>
        }
        labels={{ expand: 'Use full width', collapse: 'Back to side panel', close: 'Close task' }}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setOpen(false)}>Save</Button>
          </div>
        }
      >
        <Details />
      </ExpandableDrawer>
    </>
  );
}

function SplitWhenExpanded() {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(true);
  return (
    <>
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Controlled `expanded`: {String(expanded)}. When wide, `aside` becomes a second column; collapsed, the function
          child renders it under the main content.
        </p>
        <Button variant="outline" onClick={() => setOpen(true)}>
          Open drawer
        </Button>
      </div>
      <ExpandableDrawer
        open={open}
        onOpenChange={setOpen}
        title="Task details"
        titleSrOnly={false}
        storageKey="publikit:example:expandable-drawer:split"
        expanded={expanded}
        onExpandedChange={setExpanded}
        aside={<ActivityAside />}
        asideClassName="bg-muted/30"
      >
        {({ wide }) => (
          <>
            <Details />
            {!wide && <ActivityAside />}
          </>
        )}
      </ExpandableDrawer>
    </>
  );
}

function Bare() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Page onOpen={() => setOpen(true)} note="No header, and the main pane is not wrapped in a scroll area: the content owns its layout." />
      <ExpandableDrawer
        open={open}
        onOpenChange={setOpen}
        title="Preview"
        storageKey="publikit:example:expandable-drawer:bare"
        showHeader={false}
        mainScroll={false}
        bodyClassName="bg-muted/20"
        mainClassName="items-center justify-center gap-3 p-6"
      >
        <p className="text-sm text-muted-foreground">Custom body, centred.</p>
        <Button variant="outline" onClick={() => setOpen(false)}>
          Close
        </Button>
      </ExpandableDrawer>
    </>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Expandable Drawer',
  description:
    'The right-edge panel for create, detail and settings flows. It expands to the full width, where an `aside` turns into a second column. `DrawerSection` titles the blocks inside it.',
  covers: ['ExpandableDrawer', 'DrawerSection', 'useDrawerShortcut'],
  stories: [
    { name: 'Basic', render: Basic },
    { name: 'Header, actions and footer', render: FullChrome },
    { name: 'Aside when expanded', render: SplitWhenExpanded },
    { name: 'Drawer shortcut', render: Shortcut },
    { name: 'No header, custom body', render: Bare },
  ],
});
