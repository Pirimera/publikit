import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLatestRef, useVirtualKeyboardOpen } from '@publikit/hooks';
import {
  NavItem,
  deriveNavLists,
  isNavItemVisible,
  resolveNavActive,
  resolveNavItemBadge,
} from '@publikit/ui';
import { cn } from '@publikit/utils';
import { resolveBottomNavigationClassNames } from './class-names';
import { MoreItemsDrawer } from './more-items-drawer';
import type { BottomNavigationItem, BottomNavigationProps } from './types';

const DEFAULT_MAX_VISIBLE_ITEMS = 5;
const MIN_TARGET_WIDTH = 44;

// Measure the row after the trailing slot, safe area and host padding have taken their share.
function useBarCapacity() {
  const [capacity, setCapacity] = useState(Infinity);
  const observe = useCallback((row: HTMLDivElement | null) => {
    if (!row || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      // A desktop breakpoint can hide the whole row while its portalled drawer is open.
      if (entry.contentRect.width === 0) {
        setCapacity(0);
        return;
      }
      const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
      setCapacity(Math.max(1, Math.floor((entry.contentRect.width + gap) / (MIN_TARGET_WIDTH + gap))));
    });
    observer.observe(row);
    return () => observer.disconnect();
  }, []);
  return { capacity, observe };
}

// Only move this strip. scrollIntoView would also move the page hosting it.
function revealCurrentItem(row: HTMLDivElement) {
  const current = row.querySelector('[aria-current="page"]');
  if (!current) return;
  const bounds = row.getBoundingClientRect();
  const item = current.getBoundingClientRect();
  if (item.left < bounds.left || item.right > bounds.right) {
    row.scrollLeft += (item.left + item.right - bounds.left - bounds.right) / 2;
  }
}

/**
 * Bar items and overflow items for `overflow: 'more'`. When everything fits,
 * nothing overflows; otherwise the "More" button takes the last slot.
 */
function splitBarItems(
  visibleItems: BottomNavigationItem[],
  maxVisibleItems: number,
): { barItems: BottomNavigationItem[]; moreItems: BottomNavigationItem[] } {
  const slots = Math.max(1, Math.floor(maxVisibleItems));
  if (visibleItems.length <= slots) return { barItems: visibleItems, moreItems: [] };
  const { displayedItems, moreItems } = deriveNavLists(visibleItems, slots - 1, { capPinned: true });
  return { barItems: displayedItems, moreItems };
}

export function BottomNavigation({
  config,
  variant = 'docked',
  adapters,
  labels,
  features,
  slots,
  classNames,
  onReselect,
  trailing,
}: BottomNavigationProps) {
  const { items, getItemBadge, maxVisibleItems = DEFAULT_MAX_VISIBLE_ITEMS } = config;
  const routingAdapter = adapters?.routing;
  const overflow = features?.overflow ?? 'more';
  const showScrollSnap = features?.scrollSnap !== false;
  const keyboardOpen = useVirtualKeyboardOpen();
  const hidden = features?.hideOnKeyboard !== false && keyboardOpen;

  const resolvedClassNames = useMemo(
    () => resolveBottomNavigationClassNames(classNames),
    [classNames],
  );
  const barItemClassNames = useMemo(
    () => ({ ...resolvedClassNames, item: cn(resolvedClassNames.item, resolvedClassNames.barItem) }),
    [resolvedClassNames],
  );

  // Items are passed through as-is so `NavItem`'s memo can skip unchanged rows.
  const visibleItems = useMemo(() => items.filter(isNavItemVisible), [items]);
  const { capacity, observe } = useBarCapacity();
  const limit = Math.min(capacity, Number.isFinite(maxVisibleItems) ? maxVisibleItems : DEFAULT_MAX_VISIBLE_ITEMS);
  const { barItems, moreItems } = useMemo(
    () =>
      overflow === 'more'
        ? splitBarItems(visibleItems, limit)
        : { barItems: visibleItems, moreItems: [] },
    [overflow, visibleItems, limit],
  );

  const strip = useRef<HTMLDivElement>(null);
  const activeIndex = overflow === 'scroll'
    ? barItems.findIndex((item) => resolveNavActive(item.href, routingAdapter))
    : -1;
  useLayoutEffect(() => {
    const row = strip.current;
    if (!row || activeIndex < 0) return;
    const reveal = () => revealCurrentItem(row);
    reveal();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(reveal);
    observer.observe(row);
    return () => observer.disconnect();
  }, [activeIndex]);

  // One stable handler per item: a fresh closure each render would defeat `NavItem`'s memo.
  const reselect = useLatestRef({ onReselect, routingAdapter });
  const hasReselect = onReselect != null;
  const reselectHandlers = useMemo(() => {
    if (!hasReselect) return null;
    return new Map(
      visibleItems.map((item) => [
        item.id,
        () => {
          const latest = reselect.current;
          if (resolveNavActive(item.href, latest.routingAdapter)) latest.onReselect?.(item);
        },
      ]),
    );
  }, [hasReselect, visibleItems, reselect]);

  const renderBarItem = (item: BottomNavigationItem, scrollable: boolean) => (
    <NavItem
      key={item.id}
      item={item}
      badge={resolveNavItemBadge(item, getItemBadge)}
      routingAdapter={routingAdapter}
      classNames={scrollable ? resolvedClassNames : barItemClassNames}
      onClick={reselectHandlers?.get(item.id)}
      scrollable={scrollable}
    />
  );

  if (!visibleItems.length && !trailing) return null;

  return (
    <nav
      aria-label={labels?.navigation ?? 'Bottom navigation'}
      className={resolvedClassNames.root}
      data-slot="bottom-navigation"
      data-variant={variant}
      data-hidden={hidden || undefined}
      inert={hidden}
    >
      <div className={resolvedClassNames.content} data-slot="bottom-navigation-content">
        {overflow === 'more' ? (
          <div ref={observe} className={resolvedClassNames.itemList} data-slot="item-list">
            {barItems.map((item) => renderBarItem(item, false))}
            {moreItems.length > 0 && capacity > 0 && (
              <MoreItemsDrawer
                items={moreItems}
                reselectHandlers={reselectHandlers}
                getItemBadge={getItemBadge}
                routingAdapter={routingAdapter}
                label={labels?.more ?? 'More'}
                icon={slots?.moreIcon}
                classNames={resolvedClassNames}
              />
            )}
          </div>
        ) : (
          <div
            ref={strip}
            className={resolvedClassNames.scrollArea}
            data-slot="scroll-area"
            data-scroll-snap={showScrollSnap}
          >
            <div className={resolvedClassNames.scrollList} data-slot="scroll-list">
              {barItems.map((item) => renderBarItem(item, true))}
            </div>
          </div>
        )}

        {trailing ? (
          <div className={resolvedClassNames.trailingSection} data-slot="trailing-section">
            {trailing}
          </div>
        ) : null}
      </div>
    </nav>
  );
}
