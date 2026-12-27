import { useState } from 'react';
import { Button } from '@publikit/ui';
import { cn } from '@publikit/utils';
import { defineDemo } from '../../kit';

function Merge() {
  const [active, setActive] = useState(true);
  const [large, setLarge] = useState(false);
  const className = cn(
    'rounded-md border px-3 py-2 text-sm',
    active ? 'border-primary bg-primary text-primary-foreground' : 'bg-card text-card-foreground',
    large && 'px-5 py-3 text-base',
    'hover:opacity-90',
  );

  return (
    <div className="max-w-lg space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant={active ? 'default' : 'outline'} aria-pressed={active} onClick={() => setActive((value) => !value)}>
          Active
        </Button>
        <Button size="sm" variant={large ? 'default' : 'outline'} aria-pressed={large} onClick={() => setLarge((value) => !value)}>
          Large
        </Button>
      </div>
      <p className={className}>Merged sample</p>
      <pre className="overflow-x-auto rounded-md border bg-muted/40 p-3 font-mono text-xs">{className}</pre>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/utils',
  title: 'cn',
  description: 'Merges Tailwind class names and resolves conflicts (`px-3` yields to `px-5` when large).',
  covers: ['cn'],
  stories: [{ name: 'Conflict resolution', render: Merge }],
});
