import { useMemo, useState } from 'react';
import { Ellipsis } from 'lucide-react';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  NavItem,
  resolveNavActive,
  resolveNavItemBadge,
  useUiLabels,
  type RoutingAdapter,
} from '@publikit/ui';
import { cn } from '@publikit/utils';
import type {
  BottomNavigationClassNames,
  BottomNavigationConfig,
  BottomNavigationIcon,
  BottomNavigationItem,
} from './types';

interface MoreItemsDrawerProps {
  items: BottomNavigationItem[];
  reselectHandlers: ReadonlyMap<string, () => void> | null;
  getItemBadge?: BottomNavigationConfig['getItemBadge'];
  routingAdapter?: RoutingAdapter;
  label: string;
  icon?: BottomNavigationIcon;
  /** Resolved classes (package defaults merged with host overrides). */
  classNames: BottomNavigationClassNames;
}

/**
 * The "More" bar button and the bottom drawer holding the items past the bar.
 * The button looks active when the current page is one of those items and
 * shows a dot when any of them has a badge. Choosing an item closes the drawer.
 */
export function MoreItemsDrawer({
  items,
  reselectHandlers,
  getItemBadge,
  routingAdapter,
  label,
  icon: MoreIcon = Ellipsis,
  classNames,
}: MoreItemsDrawerProps) {
  const [open, setOpen] = useState(false);
  const { navBadgeDot } = useUiLabels();

  const isActive = items.some((item) => resolveNavActive(item.href, routingAdapter));
  const hasBadge = items.some((item) => Boolean(resolveNavItemBadge(item, getItemBadge)));

  const drawerItemClassNames = useMemo(
    () => ({ ...classNames, item: cn(classNames.item, classNames.moreItem) }),
    [classNames],
  );

  return (
    <Drawer open={open} onOpenChange={setOpen} side="bottom" modal>
      <DrawerTrigger
        render={
          <button
            type="button"
            data-slot="more-button"
            data-active={isActive}
            aria-current={isActive ? 'true' : undefined}
            className={cn(
              classNames.item,
              classNames.barItem,
              isActive ? classNames.itemActive : classNames.itemInactive,
              classNames.moreButton,
            )}
          >
            <span className={classNames.itemIconWrapper}>
              <span className="relative inline-flex shrink-0" data-slot="item-icon">
                <MoreIcon className={classNames.itemIcon} />
                {hasBadge ? (
                  <span
                    className={cn('block size-2 rounded-full bg-badge', classNames.itemBadgeDot)}
                    data-slot="item-badge"
                    data-variant="dot"
                    aria-hidden
                  />
                ) : null}
              </span>
            </span>
            <span className={classNames.itemLabel} dir="auto">
              {label}
              {hasBadge ? <> <span className="sr-only">{navBadgeDot}</span></> : null}
            </span>
          </button>
        }
      />
      <DrawerContent className={classNames.moreDrawer} contentClassName="no-scrollbar">
        <DrawerHeader>
          <DrawerTitle>{label}</DrawerTitle>
        </DrawerHeader>
        <div className={classNames.moreGrid} data-slot="more-grid">
          {items.map((item) => (
            <NavItem
              key={item.id}
              item={item}
              badge={resolveNavItemBadge(item, getItemBadge)}
              routingAdapter={routingAdapter}
              classNames={drawerItemClassNames}
              onClick={() => {
                setOpen(false);
                reselectHandlers?.get(item.id)?.();
              }}
            />
          ))}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
