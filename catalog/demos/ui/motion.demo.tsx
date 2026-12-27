import { Loader2 } from 'lucide-react';
import { Button, Popover, PopoverContent, PopoverTrigger, Progress, Skeleton } from '@publikit/ui';
import { defineDemo } from '../../kit';

function Loading() {
  return (
    <div className="grid gap-8 sm:grid-cols-2">
      <div className="space-y-2">
        <p dir="ltr" className="text-start font-mono text-xs text-muted-foreground">
          Skeleton · animate-pulse
        </p>
        <div className="space-y-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      </div>
      <div className="space-y-2">
        <p dir="ltr" className="text-start font-mono text-xs text-muted-foreground">
          Progress value=null · progress-indeterminate
        </p>
        <Progress value={null} aria-label="Uploading" />
      </div>
      <div className="space-y-2">
        <p dir="ltr" className="text-start font-mono text-xs text-muted-foreground">
          animate-spin
        </p>
        <Loader2 className="size-5 animate-spin motion-reduce:animate-none" aria-label="Loading" />
      </div>
      <div className="space-y-2">
        <p dir="ltr" className="text-start font-mono text-xs text-muted-foreground">
          shimmer
        </p>
        <p className="shimmer text-sm font-medium">Summarising 12 comments…</p>
      </div>
    </div>
  );
}

function EnterAndExit() {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Popover>
        <PopoverTrigger render={<Button variant="outline" />}>Open a popover</PopoverTrigger>
        <PopoverContent className="w-64 text-sm">
          Popups fade and scale in over 200ms from their trigger, and back out the same way.
        </PopoverContent>
      </Popover>
      <p className="max-w-sm text-sm text-muted-foreground">
        Popups, dialogs and drawers style <code className="font-mono">data-[starting-style]</code> and{' '}
        <code className="font-mono">data-[ending-style]</code>; UI SDK keeps them mounted until the exit finishes.
      </p>
    </div>
  );
}

const REDUCED = [
  ['Transitions', 'motion-reduce:transition-none', 'Popups and switches change at once.'],
  ['Indeterminate progress', 'motion-reduce:animate-pulse', 'The sliding bar becomes a pulse.'],
  ['Spinners', 'motion-reduce:animate-none', 'The icon stays; the text says it is loading.'],
] as const;

function ReducedMotion() {
  return (
    <table className="w-full text-start text-sm">
      <thead>
        <tr className="border-b text-muted-foreground">
          <th className="py-2 pe-4 text-start font-medium">Motion</th>
          <th className="py-2 pe-4 text-start font-medium">Variant</th>
          <th className="py-2 text-start font-medium">With reduced motion</th>
        </tr>
      </thead>
      <tbody>
        {REDUCED.map(([motion, variant, effect]) => (
          <tr key={motion} className="border-b last:border-0">
            <td className="py-2 pe-4">{motion}</td>
            <td dir="ltr" className="py-2 pe-4 text-start font-mono text-xs">
              {variant}
            </td>
            <td className="py-2 text-muted-foreground">{effect}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default defineDemo({
  kind: 'foundation',
  entry: '@publikit/ui',
  title: 'Motion',
  description:
    'Motion says something is happening or where something came from. Every animation has a reduced-motion form: turn on “reduce motion” in the system settings to see them.',
  covers: [],
  stories: [
    { name: 'Loading', render: Loading },
    { name: 'Enter and exit', render: EnterAndExit },
    { name: 'Reduced motion', render: ReducedMotion },
  ],
});
