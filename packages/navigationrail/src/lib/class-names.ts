import { cn } from '@publikit/utils';
import type { NavigationRailClassNames } from '../types';

export const DEFAULT_NAVIGATION_RAIL_CLASS_NAMES: NavigationRailClassNames = {
  root: 'hidden h-full w-20 shrink-0 flex-col items-center py-2 md:flex',
  nav: cn(
    'flex min-h-0 flex-1 flex-col items-center gap-1 overflow-y-auto px-2',
    'no-scrollbar',
  ),
  scrollButton: 'h-7 w-7 text-muted-foreground',
  scrollButtonHidden: 'pointer-events-none opacity-0',
  scrollButtonIcon: 'h-4 w-4',
  item:
    'relative flex w-16 shrink-0 flex-col items-center justify-center gap-1 rounded-lg px-2 py-2 text-xs transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
  itemActive: 'bg-primary/10 text-primary',
  itemInactive: 'text-muted-foreground hover:bg-muted hover:text-foreground',
  itemIconWrapper: 'relative flex items-center justify-center',
  itemIcon: 'h-5 w-5',
  itemLabel: 'max-w-14 truncate text-[11px] leading-none',
  itemBadge: 'absolute -end-2 -top-1',
  itemBadgeDot: 'absolute -end-0.5 -top-0.5 ring-2 ring-background',
  moreButton: 'h-10 w-16 shrink-0 flex-col gap-1 text-muted-foreground',
  moreButtonActive: 'bg-primary/10 text-primary',
  moreIcon: 'h-5 w-5',
  morePopover: 'flex max-h-[var(--available-height)] w-72 max-w-[calc(100vw-1rem)] flex-col p-2',
  moreGrid: 'grid grid-cols-3 gap-1',
  customizeButton:
    'mt-1 h-8 w-8 shrink-0 text-muted-foreground transition-opacity focus-visible:opacity-100',
  // Opacity only — never pointer-events-none, so keyboard users can still focus it.
  customizeButtonHidden: 'opacity-0',
  customizeIcon: 'h-4 w-4',
  customizePopover: 'flex max-h-[var(--available-height)] w-80 max-w-[calc(100vw-1rem)] flex-col p-0',
  customizeHeader: 'flex shrink-0 items-start justify-between gap-3 border-b border-border p-3',
  customizeTitle: 'text-sm font-semibold text-foreground',
  customizeDescription: 'mt-1 text-xs text-muted-foreground',
  customizeReset: 'h-auto min-h-7 max-w-[45%] gap-1.5 whitespace-normal px-2 text-xs [overflow-wrap:anywhere]',
  customizeResetIcon: 'h-3.5 w-3.5',
  customizeList: 'flex min-h-0 max-h-80 flex-col p-2',
  customizeRow:
    'flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-muted',
  customizeRowDragging: 'bg-muted shadow-sm',
  customizeGrip: 'h-7 w-7 cursor-grab text-muted-foreground active:cursor-grabbing',
  customizeGripIcon: 'h-4 w-4',
  customizePinButton: 'h-7 w-7 text-muted-foreground',
  customizePinButtonActive: 'bg-primary/10 text-primary',
  customizePinIcon: 'h-4 w-4',
  customizeRowIcon: 'h-4 w-4 shrink-0 text-muted-foreground',
  customizeRowLabel: 'min-w-0 flex-1 truncate',
  switchRoot: 'ms-auto',
};

export function resolveNavigationRailClassNames(
  classNames?: NavigationRailClassNames,
): NavigationRailClassNames {
  const merged: NavigationRailClassNames = {};

  for (const key of Object.keys(DEFAULT_NAVIGATION_RAIL_CLASS_NAMES) as Array<
    keyof NavigationRailClassNames
  >) {
    merged[key] = cn(DEFAULT_NAVIGATION_RAIL_CLASS_NAMES[key], classNames?.[key]);
  }

  return merged;
}
