import { X } from 'lucide-react';
import { cn } from '@publikit/utils';
import type { CustomFilter } from '../types';
import { filterColors } from '../lib/custom-filters';
import { formatLabel, type FiltersBarChromeLabels } from '../labels';

interface AppliedCustomFiltersProps {
  filters: CustomFilter[];
  onUnapply: (filterId: string) => void;
  labels: Pick<FiltersBarChromeLabels, 'appliedFilters' | 'unapplyFilter'>;
}

/** Chips for the custom filters narrowing the list; X stops applying one (the definition stays saved). */
export function AppliedCustomFilters({ filters, onUnapply, labels }: AppliedCustomFiltersProps) {
  if (!filters.length) return null;
  return (
    <ul aria-label={labels.appliedFilters} className="flex shrink-0 items-center gap-1.5">
      {filters.map((filter) => {
        const color = filterColors.find((c) => c.value === filter.color);
        return (
          <li
            key={filter.id}
            className={cn(
              'flex h-7 items-center gap-1.5 rounded-full ps-2.5 pe-1 text-xs font-medium',
              color?.fillClass ?? 'bg-muted',
            )}
          >
            <span aria-hidden className={cn('h-2 w-2 shrink-0 rounded-full', color?.class ?? 'bg-muted-foreground')} />
            <span className="max-w-40 truncate">{filter.name}</span>
            <button
              type="button"
              onClick={() => onUnapply(filter.id)}
              className="flex size-6 items-center justify-center rounded-full text-foreground transition-colors motion-reduce:transition-none hover:bg-foreground/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={formatLabel(labels.unapplyFilter, { name: filter.name })}
            >
              <X className="h-3 w-3" aria-hidden />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
