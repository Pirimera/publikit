import { useState } from 'react';
import { ArrowRight, FileText, Folder, Image } from 'lucide-react';
import {
  Listbox,
  ListboxGroup,
  ListboxGroupLabel,
  ListboxItem,
  ListboxItemIcon,
  ListboxItemIndicator,
  ListboxSeparator,
} from '@publikit/ui';
import { defineDemo } from '../../kit';

const TOPICS = [
  { value: 'comments', label: 'Comments' },
  { value: 'mentions', label: 'Mentions' },
  { value: 'reactions', label: 'Reactions' },
  { value: 'sign-ins', label: 'New sign-ins' },
  { value: 'billing', label: 'Billing' },
];

function Single() {
  const [value, setValue] = useState<string | null>('mentions');
  return (
    <div className="max-w-xs space-y-2">
      <Listbox aria-label="Notify me about" value={value} onValueChange={setValue}>
        {TOPICS.map((topic) => (
          <ListboxItem key={topic.value} value={topic.value}>
            {topic.label}
            <ListboxItemIndicator />
          </ListboxItem>
        ))}
      </Listbox>
      <code className="text-xs text-muted-foreground">{value ?? 'null'}</code>
    </div>
  );
}

function Multiple() {
  const [value, setValue] = useState<string[]>(['comments', 'billing']);
  return (
    <div className="max-w-xs space-y-2">
      <Listbox aria-label="Email me about" multiple value={value} onValueChange={setValue}>
        {TOPICS.map((topic) => (
          <ListboxItem key={topic.value} value={topic.value}>
            {topic.label}
            <ListboxItemIndicator />
          </ListboxItem>
        ))}
      </Listbox>
      <code className="text-xs text-muted-foreground">{value.join(', ') || '[]'}</code>
    </div>
  );
}

function ManualWithIcons() {
  const [chosen, setChosen] = useState<string | null>(null);
  return (
    <div className="max-w-xs space-y-2">
      <Listbox
        aria-label="Files"
        activation="manual"
        value={chosen}
        onValueChange={setChosen}
        className="max-h-56"
      >
        <ListboxGroup>
          <ListboxGroupLabel>Folders</ListboxGroupLabel>
          <ListboxItem value="archive">
            <ListboxItemIcon>
              <Folder className="text-primary" />
            </ListboxItemIcon>
            Archive
          </ListboxItem>
          <ListboxItem value="reports">
            <ListboxItemIcon>
              <Folder className="text-primary" />
            </ListboxItemIcon>
            Reports
          </ListboxItem>
        </ListboxGroup>
        <ListboxSeparator />
        <ListboxGroup>
          <ListboxGroupLabel>Files</ListboxGroupLabel>
          <ListboxItem value="handbook">
            <ListboxItemIcon>
              <FileText />
            </ListboxItemIcon>
            Handbook.pdf
          </ListboxItem>
          <ListboxItem value="cover">
            <ListboxItemIcon>
              <Image />
            </ListboxItemIcon>
            Cover.png
          </ListboxItem>
          <ListboxItem value="locked" disabled>
            <ListboxItemIcon>
              <FileText />
            </ListboxItemIcon>
            Locked.docx
          </ListboxItem>
          <ListboxItem value="next">
            <ListboxItemIcon mirror>
              <ArrowRight />
            </ListboxItemIcon>
            More files
          </ListboxItem>
        </ListboxGroup>
      </Listbox>
      <p className="text-xs text-muted-foreground">Chosen: {chosen ?? 'nothing'}</p>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Listbox',
  description:
    'An always-visible list to choose one option or several. One tab stop; arrow keys, Home / End and typing move between options.',
  covers: [
    'Listbox',
    'ListboxItem',
    'ListboxItemIndicator',
    'ListboxItemIcon',
    'ListboxGroup',
    'ListboxGroupLabel',
    'ListboxSeparator',
  ],
  stories: [
    { name: 'Single', description: 'Selection follows the arrow keys.', render: Single },
    {
      name: 'Multiple',
      description: 'Press or Space toggles; Shift selects a range; Ctrl / ⌘ + A selects all.',
      render: Multiple,
    },
    {
      name: 'Manual activation, groups and icons',
      description:
        '`activation="manual"`: arrows only move focus, Enter / Space / a press choose. Selection and focus are drawn apart. Icons are skipped by typeahead; `mirror` flips the arrow in RTL.',
      render: ManualWithIcons,
    },
  ],
});
