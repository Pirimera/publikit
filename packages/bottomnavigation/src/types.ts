import type { ComponentType, ReactNode } from 'react';
import type { NavBadge, RoutingAdapter } from '@publikit/ui';

/**
 * Minimal icon contract used by BottomNavigation.
 *
 * `lucide-react` icons satisfy this shape, but consumers can provide any icon
 * component that accepts a `className`.
 */
export type BottomNavigationIcon = ComponentType<{ className?: string }>;

/**
 * Navigation item data structure. Array order is display order.
 */
export interface BottomNavigationItem {
  /** Unique identifier */
  id: string;
  /** Display name (pre-translated by consumer) */
  name: string;
  /** Navigation href/path */
  href: string;
  /** Icon component */
  icon: BottomNavigationIcon;
  /** Shown instead of `icon` while the item is active (e.g. a filled variant). */
  activeIcon?: BottomNavigationIcon;
  /** Badge: a count or `'dot'` (`null` / omitted to hide) */
  badge?: NavBadge;
  /** Whether the item is shown. Default true. */
  visible?: boolean;
  /**
   * Keeps a slot in the bar before unpinned items when the list overflows into
   * "More". Pinned items still respect `maxVisibleItems` (earliest first).
   */
  pinned?: boolean;
}

/**
 * Configuration for BottomNavigation component.
 */
export interface BottomNavigationConfig {
  /** Ordered items (visible + hidden); hidden items are skipped. */
  items: BottomNavigationItem[];
  /** Badge calculation callback (overrides `item.badge` when provided). */
  getItemBadge?: (item: BottomNavigationItem) => NavBadge;
  /**
   * Slots in the bar with `overflow: 'more'`, the "More" button included when
   * it shows. Default: 5. Fewer slots are used when the row cannot fit 44px per target.
   */
  maxVisibleItems?: number;
}

/**
 * Combined adapters object for BottomNavigation.
 */
export interface BottomNavigationAdapters {
  /** Optional routing adapter for link/active-state integration */
  routing?: RoutingAdapter;
}

/**
 * Labels object for BottomNavigation.
 */
export interface BottomNavigationLabels {
  /** Accessible label for the root `<nav>`. Default: "Bottom navigation". */
  navigation?: string;
  /** "More" button label and the overflow drawer title. Default: "More". */
  more?: string;
}

/**
 * Optional feature flags.
 */
export interface BottomNavigationFeatures {
  /**
   * What happens to items past `maxVisibleItems`: `'more'` moves them into a
   * bottom drawer behind a "More" button; `'scroll'` keeps every item in one
   * horizontally scrolling row. Default: `'more'`.
   */
  overflow?: 'more' | 'scroll';
  /** Scroll snap in the `'scroll'` row. Default: true */
  scrollSnap?: boolean;
  /** Slide the bar away while an on-screen keyboard is open. Default: true */
  hideOnKeyboard?: boolean;
}

/** Replaceable pieces of the default rendering. */
export interface BottomNavigationSlots {
  /** Icon of the "More" button. Default: lucide `Ellipsis`. */
  moreIcon?: BottomNavigationIcon;
}

/**
 * Class name overrides for every visual slot of BottomNavigation.
 */
export interface BottomNavigationClassNames {
  /** Root `<nav>` element (`data-variant`; `data-hidden` while the keyboard hides it) */
  root?: string;
  /** Inner flex row container */
  content?: string;
  /** Row of bar items with `overflow: 'more'` */
  itemList?: string;
  /** Horizontally scrollable item section with `overflow: 'scroll'` */
  scrollArea?: string;
  /** Inner flex list of scrollable items */
  scrollList?: string;
  /** Wrapper around trailing content */
  trailingSection?: string;

  /** Nav item root (link/button); also the "More" button */
  item?: string;
  /** Added to the item root when active */
  itemActive?: string;
  /** Added to the item root when inactive */
  itemInactive?: string;
  /** Wrapper around the item icon (badge anchor) */
  itemIconWrapper?: string;
  /** Item icon */
  itemIcon?: string;
  /** Item text label */
  itemLabel?: string;
  /** Item count badge */
  itemBadge?: string;
  /** Item `'dot'` badge */
  itemBadgeDot?: string;
  /** Extra classes for items in the bar row (`overflow: 'more'`) */
  barItem?: string;
  /** Extra classes for items in the scroll row (`overflow: 'scroll'`) */
  scrollItem?: string;

  /** Extra classes for the "More" button */
  moreButton?: string;
  /** Overflow drawer panel */
  moreDrawer?: string;
  /** Grid of items inside the overflow drawer */
  moreGrid?: string;
  /** Extra classes for items inside the overflow drawer */
  moreItem?: string;
}

/**
 * `docked`: full width, flush with the bottom edge. `floating`: an inset,
 * rounded bar above the edge; `--bottom-navigation-inset` grows by the gap.
 */
export type BottomNavigationVariant = 'docked' | 'floating';

export interface BottomNavigationProps {
  config: BottomNavigationConfig;
  /** Default: `'docked'`. */
  variant?: BottomNavigationVariant;
  adapters?: BottomNavigationAdapters;
  labels?: BottomNavigationLabels;
  features?: BottomNavigationFeatures;
  slots?: BottomNavigationSlots;
  classNames?: BottomNavigationClassNames;
  /**
   * Called when the user taps the item of the page they are already on — the
   * usual cue to scroll that page back to the top or reset it.
   */
  onReselect?: (item: BottomNavigationItem) => void;
  /** Optional trailing slot (e.g. user menu) */
  trailing?: ReactNode;
}
