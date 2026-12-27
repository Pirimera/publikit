import { ArrowRight, Check, ChevronRight, Play } from 'lucide-react';
import { defineDemo, usePreviewEnv } from '../../kit';

const UTILITIES = [
  ['ms-8', 'Margin at the start', 'ms-8'],
  ['ps-8', 'Padding at the start', 'ps-8'],
  ['border-s-4', 'Border at the start', 'border-s-4 border-s-primary'],
  ['text-end', 'Text to the end', 'text-end'],
] as const;

function LogicalUtilities() {
  const { dir } = usePreviewEnv();
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Direction now: <strong className="text-foreground">{dir}</strong>. Switch it in the toolbar and the start moves.
      </p>
      <ul className="space-y-3">
        {UTILITIES.map(([utility, meaning, classes]) => (
          <li key={utility} className="grid items-center gap-3 sm:grid-cols-[10rem_1fr]">
            <span dir="ltr" className="text-start font-mono text-xs">
              {utility}
              <span className="block font-sans text-muted-foreground">{meaning}</span>
            </span>
            <div className="rounded-md bg-surface-2">
              <div className={`${classes} rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground`}>Start ← → End</div>
            </div>
          </li>
        ))}
        <li className="grid items-center gap-3 sm:grid-cols-[10rem_1fr]">
          <span dir="ltr" className="text-start font-mono text-xs">
            start-0
            <span className="block font-sans text-muted-foreground">Positioned at the start</span>
          </span>
          <div className="relative h-10 rounded-md bg-surface-2">
            <span className="absolute inset-y-1 start-1 flex items-center rounded bg-primary px-3 text-xs text-primary-foreground">
              Pinned
            </span>
          </div>
        </li>
      </ul>
    </div>
  );
}

function Icons() {
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <div className="space-y-2">
        <p className="text-sm font-medium">Mirrored: they point along the reading direction</p>
        <div className="flex items-center gap-4">
          <ChevronRight className="size-5 rtl:rotate-180" aria-hidden />
          <ArrowRight className="size-5 rtl:rotate-180" aria-hidden />
          <code dir="ltr" className="font-mono text-xs text-muted-foreground">
            rtl:rotate-180
          </code>
        </div>
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">Not mirrored: they mean the same everywhere</p>
        <div className="flex items-center gap-4">
          <Play className="size-5" aria-hidden />
          <Check className="size-5" aria-hidden />
          <span className="text-xs text-muted-foreground">Media controls, checks, logos</span>
        </div>
      </div>
    </div>
  );
}

function LtrRuns() {
  return (
    <ul className="space-y-3 text-sm">
      <li>
        Contrast <span dir="ltr">4.6:1</span> · phone <bdi>+44 20 7946 0000</bdi> · code{' '}
        <code dir="ltr" className="font-mono">
          ⌘K
        </code>
      </li>
      <li className="text-muted-foreground">
        Numbers, phone numbers, shortcuts and code stay left-to-right inside right-to-left text: wrap them in{' '}
        <code className="font-mono">dir=&quot;ltr&quot;</code> or <code className="font-mono">&lt;bdi&gt;</code> so the
        punctuation does not move.
      </li>
    </ul>
  );
}

export default defineDemo({
  kind: 'foundation',
  entry: '@publikit/ui',
  title: 'Direction',
  description:
    'Publikit is written with logical properties: `start` and `end`, never `left` and `right`. Set `dir` on the document; components, popups and keyboard moves follow.',
  covers: [],
  stories: [
    { name: 'Logical utilities', render: LogicalUtilities },
    { name: 'Icons', description: 'Mirror an icon only when it points somewhere.', render: Icons },
    { name: 'Left-to-right runs', render: LtrRuns },
  ],
});
