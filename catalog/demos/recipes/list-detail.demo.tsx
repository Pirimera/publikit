import { useState } from 'react';
import { Button, DrawerSection, ExpandableDrawer } from '@publikit/ui';
import { ListView } from '@publikit/views';
import { defineDemo } from '../../kit';
import { records, type RecordItem } from './records';

function ListDetail() {
  const [active, setActive] = useState<RecordItem | null>(null);
  const [open, setOpen] = useState(false);
  return (
    <div className="h-80">
      <ListView
        items={records}
        selectedItemId={open ? active?.id : undefined}
        onItemSelect={(item) => {
          setActive(item);
          setOpen(true);
        }}
        renderItem={(item, state) => (
          <Button className="w-full justify-start" variant="outline" {...state.controlProps} onClick={state.onSelect}>
            {item.label}
          </Button>
        )}
      />
      <ExpandableDrawer
        storageKey="recipe:list-detail"
        title={active?.label ?? 'Details'}
        open={open}
        onOpenChange={setOpen}
      >
        <DrawerSection title="Instructions">
          <p>{active?.detail}</p>
        </DrawerSection>
      </ExpandableDrawer>
    </div>
  );
}

export default defineDemo({
  kind: 'recipe',
  entry: '@publikit/views',
  title: 'List and detail',
  description: 'Open a selected list record in a detail drawer. Keep the record mounted while the panel closes.',
  covers: ['ListView'],
  imports: [
    { entry: '@publikit/views', names: ['ListView'] },
    { entry: '@publikit/ui', names: ['Button', 'DrawerSection', 'ExpandableDrawer'] },
  ],
  stories: [{ name: 'Record details', render: ListDetail }],
});
