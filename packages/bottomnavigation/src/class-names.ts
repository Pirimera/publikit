import { cn } from '@publikit/utils';
import type { BottomNavigationClassNames } from './types';

// ---------------------------------------------------------------------------
// Class names
// ---------------------------------------------------------------------------

// Class strings stay literal: Tailwind reads them from the source text.
export const DEFAULT_BOTTOM_NAVIGATION_CLASS_NAMES: BottomNavigationClassNames = {
  root: cn(
    'fixed inset-x-0 bottom-0 z-50 md:hidden',
    // Paint the border inside the bar so it does not add to --bottom-navigation-inset.
    'before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:border-t before:border-border/60 data-[variant=floating]:before:border',
    'bg-background/80 pb-[var(--safe-area-bottom,env(safe-area-inset-bottom,0px))] backdrop-blur-xl backdrop-saturate-150',
    'data-[variant=floating]:inset-x-[var(--bottom-navigation-floating-gap,0.75rem)] data-[variant=floating]:bottom-[calc(var(--bottom-navigation-floating-gap,0.75rem)+var(--safe-area-bottom,env(safe-area-inset-bottom,0px)))]',
    'data-[variant=floating]:rounded-2xl data-[variant=floating]:pb-0 data-[variant=floating]:shadow-lg data-[variant=floating]:shadow-black/20',
    'transition-transform duration-200 ease-out motion-reduce:transition-none data-[hidden]:translate-y-full',
    'data-[variant=floating]:data-[hidden]:translate-y-[calc(100%+var(--bottom-navigation-floating-gap,0.75rem)+var(--safe-area-bottom,env(safe-area-inset-bottom,0px)))]',
  ),
  content: 'flex h-[var(--bottom-navigation-height,4rem)] items-center gap-1 pl-[calc(0.5rem+var(--safe-area-left,env(safe-area-inset-left,0px)))] pr-[calc(0.5rem+var(--safe-area-right,env(safe-area-inset-right,0px)))]',
  itemList: 'flex h-full min-w-0 flex-1 items-center gap-1',
  scrollArea: cn(
    'min-w-0 flex-1 overflow-x-auto overscroll-x-contain scroll-fade-x',
    'data-[scroll-snap=true]:snap-x data-[scroll-snap=true]:snap-mandatory',
    'no-scrollbar',
  ),
  scrollList: 'flex w-max min-w-full items-center gap-1 p-0.5',
  trailingSection: 'flex shrink-0 items-center ps-1',
  // Same icon-box language as @publikit/navigationrail: rounded
  // square behind the icon, not a widening Material pill. `data-active` (not
  // only aria-current=page) so the More trigger lights up the same way.
  item: cn(
    'group relative flex min-w-14 flex-col items-center justify-center gap-1.5 rounded-lg px-0 py-1 transition-colors motion-reduce:transition-none',
    'outline-none focus-visible:ring-2 focus-visible:ring-ring',
  ),
  itemActive: 'bg-transparent text-primary shadow-none',
  itemInactive: 'text-muted-foreground hover:bg-transparent hover:text-foreground',
  itemIconWrapper: cn(
    'relative flex items-center justify-center rounded-lg p-2 transition-colors motion-reduce:transition-none',
    'group-hover:bg-muted',
    'group-data-[active=true]:bg-primary/20 group-data-[active=true]:text-primary',
  ),
  itemIcon: 'h-5 w-5',
  itemLabel: 'w-full truncate text-center text-[10px] font-normal leading-none',
  // Anchored to the icon (see NavItem `item-icon`), not the padded chrome box.
  itemBadge: 'absolute -end-2 -top-1.5 ring-2 ring-background',
  itemBadgeDot: 'absolute -end-0.5 -top-0.5 ring-2 ring-background',
  barItem: 'min-w-0 flex-1',
  scrollItem: 'w-16 shrink-0 snap-center',
  moreButton: '',
  moreDrawer: '[--drawer-inset-start:max(var(--layout-shell-inset,0.625rem),var(--safe-area-left,env(safe-area-inset-left,0px)),var(--safe-area-right,env(safe-area-inset-right,0px)))]',
  moreGrid: 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,4rem),1fr))] gap-x-2 gap-y-4 p-4 pb-[calc(1rem+var(--safe-area-bottom,env(safe-area-inset-bottom,0px)))]',
  moreItem: 'min-w-0 py-2 [&>span:last-child]:whitespace-normal [&>span:last-child]:wrap-anywhere [&>span:last-child]:leading-tight',
};

export function resolveBottomNavigationClassNames(
  classNames?: BottomNavigationClassNames,
): BottomNavigationClassNames {
  const merged: BottomNavigationClassNames = {};

  for (const key of Object.keys(DEFAULT_BOTTOM_NAVIGATION_CLASS_NAMES) as Array<
    keyof BottomNavigationClassNames
  >) {
    merged[key] = cn(DEFAULT_BOTTOM_NAVIGATION_CLASS_NAMES[key], classNames?.[key]);
  }

  return merged;
}
