import { useState } from 'react';
import { Button, ScrollArea } from '@publikit/ui';
import { useScrollOverflow } from '@publikit/hooks';
import { defineDemo } from '../../kit';

const LINES = Array.from({ length: 24 }, (_, index) => `Line ${index + 1} · editorial rundown`);

function Vertical() {
  const [element, setElement] = useState<HTMLElement | null>(null);
  const { canScrollBackward, canScrollForward, scrollBackward, scrollForward } = useScrollOverflow(element);

  return (
    <div className="max-w-sm space-y-3">
      <div className="flex gap-2">
        <Button size="sm" variant="outline" disabled={!canScrollBackward} onClick={scrollBackward}>
          Up
        </Button>
        <Button size="sm" variant="outline" disabled={!canScrollForward} onClick={scrollForward}>
          Down
        </Button>
        <span className="self-center text-xs text-muted-foreground">
          {canScrollBackward || canScrollForward ? 'Overflow' : 'Fits'}
        </span>
      </div>
      <ScrollArea className="h-40 rounded-md border" viewportRef={setElement}>
        <ul className="space-y-1 p-3 text-sm">
          {LINES.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </ScrollArea>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/hooks',
  title: 'Scroll overflow',
  description: 'Whether a scroll container has hidden content, and step buttons to move it.',
  covers: ['useScrollOverflow'],
  stories: [{ name: 'Vertical list', render: Vertical }],
});
