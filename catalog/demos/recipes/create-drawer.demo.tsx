import { useState } from 'react';
import { Button, DrawerSection, ExpandableDrawer, Input, Textarea } from '@publikit/ui';
import { defineDemo } from '../../kit';

function CreateDrawer() {
  const [open, setOpen] = useState(true);
  const [title, setTitle] = useState('Harbour tunnel');
  const [notes, setNotes] = useState('Confirm the opening date with the city desk.');
  const [created, setCreated] = useState<string | null>(null);

  const create = () => {
    const name = title.trim();
    if (!name) {
      return;
    }
    setCreated(name);
    setOpen(false);
  };

  return (
    <div className="p-6">
      <Button variant="outline" onClick={() => setOpen(true)}>
        New story
      </Button>
      {created && (
        <p className="mt-3 text-sm text-muted-foreground" role="status">
          Created “{created}”.
        </p>
      )}
      <ExpandableDrawer
        open={open}
        onOpenChange={setOpen}
        title="New story"
        storageKey="publikit:example:recipe:create-drawer"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={create}>Create story</Button>
          </div>
        }
      >
        <div className="flex flex-col gap-6 p-5">
          <DrawerSection title="Details" hint="Required">
            <div className="space-y-1.5">
              <label htmlFor="recipe-story-title" className="text-sm font-medium">
                Title
              </label>
              <Input id="recipe-story-title" value={title} onChange={(event) => setTitle(event.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="recipe-story-notes" className="text-sm font-medium">
                Notes
              </label>
              <Textarea id="recipe-story-notes" rows={4} value={notes} onChange={(event) => setNotes(event.target.value)} />
            </div>
          </DrawerSection>
        </div>
      </ExpandableDrawer>
    </div>
  );
}

export default defineDemo({
  kind: 'recipe',
  entry: '@publikit/ui',
  title: 'Create drawer',
  description:
    'A create flow in `ExpandableDrawer`: fields in `DrawerSection`, Cancel and the primary action in `footer`. The drawer remembers whether it was expanded (`storageKey`). The host keeps the draft.',
  covers: ['ExpandableDrawer', 'DrawerSection'],
  imports: [{ entry: '@publikit/ui', names: ['ExpandableDrawer', 'DrawerSection', 'Button', 'Input', 'Textarea'] }],
  stories: [
    {
      name: 'New story',
      description: 'Opens on the form. Create closes the drawer and confirms the title; New story opens it again.',
      render: CreateDrawer,
      onDemand: true,
    },
  ],
});
