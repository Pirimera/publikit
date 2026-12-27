import { useMemo, type RefObject } from 'react';
import { MoreHorizontal } from 'lucide-react';
import {
  Button,
  NavItem,
  isNavItemVisible,
  ScrollArea,
  Popover,
  PopoverContent,
  PopoverTrigger,
  resolveNavActive,
  resolveNavItemBadge,
  type NavBadge,
} from '@publikit/ui';
import { cn } from '@publikit/utils';
import { resolveNavigationRailClassNames } from '../lib/class-names';
import { DEFAULT_NAVIGATION_RAIL_LABELS } from '../lib/labels';
import { useRailPopover } from '../lib/rail-anchor';
import type {
  NavigationItem,
  RoutingAdapter,
  NavigationRailClassNames,
  NavigationRailSlots,
} from '../types';

export interface MoreItemsPopoverProps {
  items: NavigationItem[];
  routingAdapter?: RoutingAdapter;
  getItemBadge?: (item: NavigationItem) => NavBadge;
  label?: string;
  /** Overrides merged onto the package defaults. */
  classNames?: NavigationRailClassNames;
  slots?: NavigationRailSlots;
  /** The rail element: the popover opens past its edge instead of over it. */
  railRef?: RefObject<HTMLElement | null>;
}

/**
 * "More items" overflow popover. Styled by default; `classNames` refine it.
 * Closes after an item is chosen; the trigger looks active when the current
 * route is one of the overflow items.
 */
export function MoreItemsPopover({
  items,
  routingAdapter,
  getItemBadge,
  label,
  classNames: classNamesProp,
  slots,
  railRef,
}: MoreItemsPopoverProps) {
  const classNames = useMemo(() => resolveNavigationRailClassNames(classNamesProp), [classNamesProp]);
  const visible = useMemo(() => items.filter(isNavItemVisible), [items]);
  if (!visible.length) return null;
  return (
    <OverflowMenu
      items={visible}
      label={label}
      routingAdapter={routingAdapter}
      getItemBadge={getItemBadge}
      classNames={classNames}
      slots={slots}
      railRef={railRef}
    />
  );
}

function OverflowMenu({
  items, label, routingAdapter, getItemBadge, classNames, slots, railRef,
}: MoreItemsPopoverProps & { classNames: NavigationRailClassNames }) {
  const { triggerRef, anchor, open, changeOpen } = useRailPopover(railRef);
  const hasActiveItem = items.some(item => resolveNavActive(item.href, routingAdapter));
  const MoreIcon = slots?.moreIcon ?? MoreHorizontal;

  return (
    <Popover open={open} onOpenChange={changeOpen}>
      <PopoverTrigger
        render={
          <Button
            ref={triggerRef}
            type="button"
            variant="ghost"
            size="sm"
            aria-label={label ?? DEFAULT_NAVIGATION_RAIL_LABELS.more}
            aria-current={hasActiveItem ? 'true' : undefined}
            data-active={hasActiveItem || undefined}
            className={cn(classNames.moreButton, hasActiveItem && classNames.moreButtonActive)}
          >
            <MoreIcon className={classNames.moreIcon} aria-hidden />
          </Button>
        }
      />
      <PopoverContent
        side="end"
        align="start"
        anchor={anchor}
        className={classNames.morePopover}
      >
        <ScrollArea className="flex min-h-0 flex-col" viewportClassName="h-auto min-h-0">
          <div className={classNames.moreGrid} data-slot="more-grid">
            {items.map((item) => (
              <NavItem
                key={item.id}
                item={item}
                badge={resolveNavItemBadge(item, getItemBadge)}
                routingAdapter={routingAdapter}
                classNames={classNames}
                onClick={() => changeOpen(false)}
              />
            ))}
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
