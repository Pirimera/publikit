import { useState } from 'react';
import { FileText, MoreHorizontal } from 'lucide-react';
import { Button, StretchedButton } from '@publikit/ui';
import { defineDemo } from '../../kit';

function Card() {
  const [opened, setOpened] = useState(0);
  return (
    <div className="space-y-3">
      <div className="relative max-w-sm rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40">
        <FileText className="mb-3 h-6 w-6 text-primary" aria-hidden />
        <h3 className="text-sm font-semibold">
          <StretchedButton className="after:rounded-xl" onClick={() => setOpened((count) => count + 1)}>
            Spring campaign brief
          </StretchedButton>
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          The whole card is the hit area of the title button. Tab to it to see the focus ring around the card.
        </p>
      </div>
      <p className="text-sm text-muted-foreground">Opened {opened} times.</p>
    </div>
  );
}

function WithSiblingControls() {
  const [log, setLog] = useState('nothing yet');
  return (
    <div className="space-y-3">
      <ul className="max-w-md divide-y divide-border rounded-lg border border-border">
        {['Press release draft', 'Budget 2026', 'Quarterly review notes for the regional finance team'].map((title) => (
          <li key={title} className="relative flex items-center justify-between gap-3 px-3 py-2 hover:bg-muted/40">
            <StretchedButton className="min-w-0 truncate text-sm" onClick={() => setLog(`Opened “${title}”`)}>
              {title}
            </StretchedButton>
            <Button
              variant="ghost"
              size="icon-sm"
              className="relative z-10"
              aria-label={`More actions for ${title}`}
              onClick={() => setLog(`Menu for “${title}”`)}
            >
              <MoreHorizontal />
            </Button>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted-foreground">Last: {log}</p>
    </div>
  );
}

function States() {
  return (
    <div className="flex flex-wrap gap-4">
      <div className="relative w-48 rounded-lg border border-border p-3 text-sm">
        <StretchedButton disabled className="disabled:cursor-not-allowed disabled:opacity-50">
          Disabled row
        </StretchedButton>
      </div>
      <div className="relative w-48 rounded-lg border border-border p-3 text-sm">
        <StretchedButton type="submit">type="submit"</StretchedButton>
      </div>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Stretched Button',
  description:
    'The control that activates a whole card or row: its `::after` covers the nearest positioned ancestor, so the card needs `relative`.',
  covers: ['StretchedButton'],
  stories: [
    { name: 'Clickable card', render: Card },
    {
      name: 'Rows with their own controls',
      description: 'Other controls stay siblings of the button with `relative z-10`, never nested in it.',
      render: WithSiblingControls,
    },
    { name: 'Native button props', render: States },
  ],
});
