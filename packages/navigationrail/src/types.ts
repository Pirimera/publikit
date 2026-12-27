import type { ComponentType } from 'react';
import type { NavBadge, RoutingAdapter } from '@publikit/ui';

/**
 * Minimal icon contract used by the package.
 *
 * `lucide-react` icons satisfy this shape, but consumers can provide any icon
 * component that accepts a `className`.
 */
export type NavigationRailIcon = ComponentType<{ className?: string }>;

/**
 * Routing contract, shared with `@publikit/ui` navigation items: `isActive`,
 * `renderLink` and `onNavigate`. The package never imports a router.
 */
export type { NavLinkRenderProps, RoutingAdapter } from '@publikit/ui';

/**
 * Navigation item data structure.
 *
 * Array order is display order. `visible` defaults to true; `pinned` keeps the
 * item on the rail when the list overflows.
 */
export interface NavigationItem {
  /** Unique identifier */
  id: string;
  /** Display name (pre-translated by consumer) */
  name: string;
  /** Navigation href/path */
  href: string;
  /** Icon component */
  icon: NavigationRailIcon;
  /** Badge: a count or `'dot'` (`null` / omitted to hide) */
  badge?: NavBadge;
  /** Whether item is visible. Default true. */
  visible?: boolean;
  /** Whether item is pinned (always shown on the rail when visible). */
  pinned?: boolean;
}

/**
 * Persistence callbacks for the customization popover.
 * The host supplies the updated items and rolls back optimistic writes on error.
 * Further writes are blocked until the current promise settles.
 * Omit the whole object from `config` to hide customization.
 */
export interface NavigationRailCustomization {
  onReorder: (items: NavigationItem[]) => Promise<void>;
  onToggleVisibility: (itemId: string) => Promise<void>;
  onTogglePinned: (itemId: string) => Promise<void>;
  onReset: () => Promise<void>;
}

/**
 * Configuration for NavigationRail.
 */
export interface NavigationRailConfig {
  /** Ordered items (visible + hidden). Package derives rail / overflow / customize lists. */
  items: NavigationItem[];
  /** When set, the customization popover is shown. */
  customization?: NavigationRailCustomization;
  /** Badge calculation callback (overrides `item.badge` when provided). */
  getItemBadge?: (item: NavigationItem) => NavBadge;
}

export type NavigationRailAction =
  | 'reorder'
  | 'toggle-visibility'
  | 'toggle-pinned'
  | 'reset';

export interface NavigationRailActionError {
  action: NavigationRailAction;
  itemId?: string;
  error: unknown;
}

/**
 * Combined adapters object for NavigationRail
 */
export interface NavigationRailAdapters {
  /** Optional routing adapter for link/active-state integration */
  routing?: RoutingAdapter;
}

/**
 * Labels for the customization popover (pass translated strings).
 * Functions receive the item's display name.
 */
export interface CustomizationLabels {
  title?: string;
  description?: string;
  reset?: string;
  /** Accessible name of a row's drag handle. */
  reorder?: (name: string) => string;
  /** Accessible name of a row's pin toggle. */
  pin?: (name: string) => string;
  /** Accessible name of a row's visibility switch. */
  show?: (name: string) => string;
  /** Screen-reader instructions for keyboard reordering. */
  dragInstructions?: string;
  /** Screen-reader announcement when a drag starts. */
  dragStart?: (name: string) => string;
  /** Screen-reader announcement while dragging over another item. */
  dragOver?: (name: string, overName: string) => string;
  /** Screen-reader announcement when an item is dropped. */
  dragEnd?: (name: string, overName: string) => string;
  /** Screen-reader announcement when a drag is cancelled. */
  dragCancel?: (name: string) => string;
}

/**
 * Labels object for NavigationRail.
 */
export interface NavigationRailLabels {
  /** Accessible label for the outer `<aside>` */
  root?: string;
  /** Accessible label for the inner `<nav>` */
  navigation?: string;
  /** Accessible label for the scroll-up button */
  scrollUp?: string;
  /** Accessible label for the scroll-down button */
  scrollDown?: string;
  /** Accessible label for the overflow trigger */
  more?: string;
  customization?: CustomizationLabels;
}

export type ResolvedCustomizationLabels = Required<CustomizationLabels>;

export type ResolvedNavigationRailLabels = Required<Omit<NavigationRailLabels, 'customization'>> & {
  customization: ResolvedCustomizationLabels;
};

/**
 * Optional feature flags. Defaults keep all behaviour enabled.
 */
export interface NavigationRailFeatures {
  /** Render scroll up/down buttons. */
  scrollButtons?: boolean;
  /** Render overflow items in the "more" popover. */
  overflow?: boolean;
}

/**
 * Class name overrides for every visual slot of NavigationRail.
 *
 * The package ships with token-driven defaults. Provide class names here to
 * customize or extend each part.
 *
 * The active and inactive variants merge with the base item class before rendering the link.
 */
export interface NavigationRailClassNames {
  /** Root `<aside>` element */
  root?: string;
  /** Scrollable `<nav>` container */
  nav?: string;

  /** Up/down scroll buttons */
  scrollButton?: string;
  /** Applied to a scroll button when it is not currently actionable */
  scrollButtonHidden?: string;
  /** Icon inside scroll buttons */
  scrollButtonIcon?: string;

  /** Rail item root (link/button) */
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
  /** Item badge */
  itemBadge?: string;
  /** Item `'dot'` badge */
  itemBadgeDot?: string;

  /** "More items" trigger button */
  moreButton?: string;
  /** Added to the more trigger when an overflow item is the active route */
  moreButtonActive?: string;
  /** Icon inside the "more" trigger */
  moreIcon?: string;
  /** "More items" popover content */
  morePopover?: string;
  /** Grid wrapper inside the more popover */
  moreGrid?: string;

  /** Customization trigger button */
  customizeButton?: string;
  /** Applied to the customization trigger when hidden (not hovered/open) */
  customizeButtonHidden?: string;
  /** Icon inside the customization trigger */
  customizeIcon?: string;
  /** Customization popover content */
  customizePopover?: string;
  /** Header section of the customization popover */
  customizeHeader?: string;
  /** Header title text */
  customizeTitle?: string;
  /** Header description text */
  customizeDescription?: string;
  /** Reset button */
  customizeReset?: string;
  /** Reset button icon */
  customizeResetIcon?: string;
  /** Scrollable list container in the customization popover */
  customizeList?: string;
  /** A single customization row */
  customizeRow?: string;
  /** Added to a customization row while dragging */
  customizeRowDragging?: string;
  /** Drag handle button */
  customizeGrip?: string;
  /** Drag handle icon */
  customizeGripIcon?: string;
  /** Pin toggle button */
  customizePinButton?: string;
  /** Added to the pin toggle button when pinned */
  customizePinButtonActive?: string;
  /** Pin icon */
  customizePinIcon?: string;
  /** Row icon (item icon shown in the list) */
  customizeRowIcon?: string;
  /** Row label text */
  customizeRowLabel?: string;
  /** Switch root */
  switchRoot?: string;
}

/**
 * Slot overrides. Provide custom icon components or extra content.
 * All icons default to `lucide-react` icons.
 */
export interface NavigationRailSlots {
  /** Icon for the scroll-up button */
  scrollUpIcon?: NavigationRailIcon;
  /** Icon for the scroll-down button */
  scrollDownIcon?: NavigationRailIcon;
  /** Icon for the "more items" trigger */
  moreIcon?: NavigationRailIcon;
  /** Icon for the customization trigger */
  customizeIcon?: NavigationRailIcon;
  /** Icon for the drag handle */
  gripIcon?: NavigationRailIcon;
  /** Icon for the reset button */
  resetIcon?: NavigationRailIcon;
  /** Icon for the pin toggle */
  pinIcon?: NavigationRailIcon;
}
