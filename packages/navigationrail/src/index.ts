/**
 * @publikit/navigationrail - Styled desktop vertical navigation rail
 *
 * Ships with token-driven default class names. Provide `classNames` to customize
 * each slot and `slots` to swap icons.
 *
 * @packageDocumentation
 */

export { NavigationRail } from './components/NavigationRail';
export type { MoreItemsPopoverProps } from './components/MoreItemsPopover';
export type { NavigationCustomizationPopoverProps } from './components/NavigationCustomizationPopover';
export type { NavigationRailProps } from './components/NavigationRail';

export { MoreItemsPopover, NavigationCustomizationPopover } from './components';

export type {
  NavigationItem,
  NavigationRailConfig,
  NavigationRailCustomization,
  NavigationRailAdapters,
  NavigationRailClassNames,
  NavigationRailFeatures,
  NavigationRailSlots,
  NavigationRailLabels,
  NavigationRailAction,
  NavigationRailActionError,
  NavigationRailIcon,
  CustomizationLabels,
  ResolvedCustomizationLabels,
  ResolvedNavigationRailLabels,
  RoutingAdapter,
  NavLinkRenderProps,
} from './types';

export {
  DEFAULT_NAVIGATION_RAIL_LABELS,
  resolveNavigationRailLabels,
  resolveCustomizationLabels,
} from './lib/labels';
