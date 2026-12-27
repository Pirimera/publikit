import { Skeleton } from '@publikit/ui';
import { defineDemo } from '../../kit';

function Shapes() {
  return (
    <div className="flex flex-wrap items-center gap-6">
      <Skeleton className="h-4 w-48" />
      <Skeleton className="size-12 rounded-full" />
      <Skeleton className="h-9 w-24" />
      <Skeleton className="h-24 w-40 rounded-xl" />
    </div>
  );
}

function ListRows() {
  return (
    <div role="status" className="max-w-sm space-y-4" aria-busy="true" aria-label="Loading members">
      {[0, 1, 2].map((row) => (
        <div key={row} className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

function Card() {
  return (
    <div role="status" className="max-w-xs space-y-3 rounded-lg border p-4" aria-busy="true" aria-label="Loading article">
      <Skeleton className="aspect-video w-full" />
      <Skeleton className="h-5 w-4/5" />
      <div className="space-y-2">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Skeleton',
  description: 'A pulsing placeholder; size and shape come from `className`.',
  covers: ['Skeleton'],
  stories: [
    { name: 'Shapes', render: Shapes },
    { name: 'List rows', render: ListRows },
    { name: 'Card', render: Card },
  ],
});
