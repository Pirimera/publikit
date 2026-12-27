import { useState } from 'react';
import { Button, ScrollArea } from '@publikit/ui';
import { useScrollRestoration } from '@publikit/hooks';
import { defineDemo } from '../../kit';

const memory = new Map<string, string>();
const memoryStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => {
    memory.set(key, value);
  },
};

function RestoredList({ storageKey }: { storageKey: string }) {
  const [element, setElement] = useState<HTMLElement | null>(null);
  useScrollRestoration(element, { storageKey, storage: memoryStorage });

  return (
    <ScrollArea className="h-48 rounded-md border" viewportRef={setElement}>
      <ul className="space-y-1 p-3 text-sm">
        {Array.from({ length: 30 }, (_, index) => (
          <li key={index} className="rounded-md bg-muted/40 px-2 py-1.5">
            Row {index + 1}
          </li>
        ))}
      </ul>
    </ScrollArea>
  );
}

function Demo() {
  const [mounted, setMounted] = useState(true);
  return (
    <div className="max-w-sm space-y-3">
      <p className="text-sm text-muted-foreground">
        Scroll the list, unmount it, then mount again — the position comes back from the in-memory store.
      </p>
      <Button size="sm" variant="outline" onClick={() => setMounted((value) => !value)}>
        {mounted ? 'Unmount' : 'Mount'}
      </Button>
      {mounted ? <RestoredList storageKey="publikit-example-scroll-restoration" /> : null}
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/hooks',
  title: 'Scroll restoration',
  description: 'Saves and restores a scroll container position under a storage key.',
  covers: ['useScrollRestoration'],
  stories: [{ name: 'Remember position', render: Demo }],
});
