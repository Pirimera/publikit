import { useState } from 'react';
import { CalendarDays, FileText, Megaphone, Newspaper, Workflow } from 'lucide-react';
import {
  Button,
  TemplateGallery,
  type TemplateGalleryItem,
  type TemplateGalleryLabels,
  type TemplateGallerySection,
} from '@publikit/ui';
import { defineDemo } from '../../kit';

const LABELS: TemplateGalleryLabels = {
  apply: 'Use template',
  cancel: 'Cancel',
  expand: 'Expand',
  collapse: 'Collapse',
  close: 'Close',
};

const SECTIONS: TemplateGallerySection[] = [
  {
    id: 'editorial',
    title: 'Editorial',
    items: [
      {
        id: 'news',
        title: 'News desk',
        description: 'Draft, edit, legal check, publish.',
        icon: <Newspaper />,
        meta: <span className="text-xs text-muted-foreground">4 stages</span>,
      },
      {
        id: 'feature',
        title: 'Long-form feature',
        description: 'Pitch, research, writing, two rounds of editing, fact check and layout before it is published.',
        icon: <FileText />,
        meta: <span className="text-xs text-muted-foreground">7 stages</span>,
      },
    ],
  },
  {
    id: 'marketing',
    title: 'Marketing',
    items: [
      {
        id: 'campaign',
        title: 'Campaign',
        description: 'Brief, creative, approval, launch.',
        icon: <Megaphone />,
        meta: <span className="text-xs text-muted-foreground">4 stages</span>,
      },
      { id: 'event', title: 'Event', icon: <CalendarDays /> },
    ],
  },
  { id: 'custom', title: 'Your templates', items: [], emptyLabel: 'You have not saved a template yet.' },
  { id: 'hidden', title: 'Hidden: empty and no emptyLabel', items: [] },
];

function Page({ onOpen, note }: { onOpen: () => void; note: string }) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{note}</p>
      <Button variant="outline" onClick={onOpen}>
        Choose a template
      </Button>
    </div>
  );
}

function Preview({ item }: { item: TemplateGalleryItem }) {
  return (
    <div className="space-y-2">
      <h4 className="text-sm font-semibold">{item.title}</h4>
      <p className="text-sm text-muted-foreground">{item.description ?? 'No description.'}</p>
      <ol className="list-decimal space-y-1 ps-5 text-sm text-muted-foreground">
        <li>Draft</li>
        <li>Review</li>
        <li>Publish</li>
      </ol>
    </div>
  );
}

function Basic() {
  const [open, setOpen] = useState(false);
  const [applied, setApplied] = useState('none');
  return (
    <>
      <Page onOpen={() => setOpen(true)} note={`Select a card, then apply. Applied: ${applied}.`} />
      <TemplateGallery
        open={open}
        onOpenChange={setOpen}
        title="Workflow templates"
        storageKey="publikit:example:template-gallery:basic"
        sections={SECTIONS}
        labels={LABELS}
        onApply={(item) => {
          setApplied(item.title);
          setOpen(false);
        }}
      />
    </>
  );
}

function WithPreview() {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  return (
    <>
      <Page
        onOpen={() => setOpen(true)}
        note="`renderPreview` shows details of the selected template: under the list, or in a side pane when the drawer is expanded. Applying takes a moment here, to show the pending state."
      />
      <TemplateGallery
        open={open}
        onOpenChange={setOpen}
        title="Workflow templates"
        storageKey="publikit:example:template-gallery:preview"
        sections={SECTIONS.slice(0, 2)}
        labels={{ ...LABELS, apply: 'Install' }}
        pending={pending}
        renderPreview={(item) => <Preview item={item} />}
        onApply={() => {
          setPending(true);
          return new Promise<void>((resolve) => {
            window.setTimeout(() => {
              setPending(false);
              setOpen(false);
              resolve();
            }, 1200);
          });
        }}
      />
    </>
  );
}

function Untitled() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Page onOpen={() => setOpen(true)} note="One section without a title." />
      <TemplateGallery
        open={open}
        onOpenChange={setOpen}
        title="Page templates"
        storageKey="publikit:example:template-gallery:untitled"
        sections={[
          {
            id: 'all',
            items: [
              { id: 'meeting', title: 'Meeting notes', description: 'Agenda, decisions, actions.', icon: <FileText /> },
              { id: 'process', title: 'Procedure', description: 'Steps, owners and checks.', icon: <Workflow /> },
            ],
          },
        ]}
        labels={LABELS}
        onApply={() => setOpen(false)}
      />
    </>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Template Gallery',
  description: 'A drawer for picking a seed template: select a card, optionally preview it, then apply.',
  covers: ['TemplateGallery'],
  stories: [
    {
      name: 'Sections',
      description: 'Titled sections, a section with an empty label, and an empty section that is hidden.',
      render: Basic,
    },
    { name: 'Preview and pending', render: WithPreview },
    { name: 'Untitled section', render: Untitled },
  ],
});
