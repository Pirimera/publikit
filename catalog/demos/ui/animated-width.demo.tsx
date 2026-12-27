import { useState } from 'react';
import { Check, Copy, Loader2 } from 'lucide-react';
import { Button, AnimatedWidth } from '@publikit/ui';
import { defineDemo } from '../../kit';

const LABELS = ['Save', 'Saving changes…', 'All changes saved to the cloud'];

function Basic() {
  const [index, setIndex] = useState(0);
  return (
    <div className="space-y-3">
      <div className="inline-flex rounded-full border border-border bg-muted/40">
        <AnimatedWidth contentClassName="px-4 py-2 text-sm">{LABELS[index]}</AnimatedWidth>
      </div>
      <div>
        <Button variant="outline" size="sm" onClick={() => setIndex((current) => (current + 1) % LABELS.length)}>
          Next label
        </Button>
      </div>
    </div>
  );
}

function CopyButton() {
  const [copied, setCopied] = useState(false);
  return (
    <Button variant="outline" onClick={() => setCopied((value) => !value)}>
      <AnimatedWidth contentClassName="flex items-center gap-2">
        {copied ? <Check /> : <Copy />}
        {copied ? 'Link copied to clipboard' : 'Copy link'}
      </AnimatedWidth>
    </Button>
  );
}

function StatusPill() {
  const [busy, setBusy] = useState(true);
  return (
    <div className="flex items-center gap-3">
      <AnimatedWidth className="rounded-full bg-primary/10 text-primary" contentClassName="flex items-center gap-2 px-3 py-1.5 text-xs font-medium">
        {busy ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Uploading 3 files
          </>
        ) : (
          'Done'
        )}
      </AnimatedWidth>
      <Button variant="ghost" size="sm" onClick={() => setBusy((value) => !value)}>
        Toggle
      </Button>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Animated Width',
  description: 'Animates its width to the width of its content, so swapping children morphs instead of jumping.',
  covers: ['AnimatedWidth'],
  stories: [
    { name: 'Changing label', render: Basic },
    { name: 'Inside a button', render: CopyButton },
    { name: 'Status pill with className', render: StatusPill },
  ],
});
