import {
  useMemo,
  useRef,
  useState,
  useCallback,
  type FocusEvent,
  type ReactNode,
} from 'react';
import { ChevronUp, ChevronDown } from 'lucide-react';
import { Button, NavItem, deriveNavLists, resolveNavItemBadge } from '@publikit/ui';
import { useMediaQuery, useScrollOverflow, useScrollRestoration } from '@publikit/hooks';
import { cn } from '@publikit/utils';
import { MoreItemsPopover } from './MoreItemsPopover';
import { NavigationCustomizationPopover } from './NavigationCustomizationPopover';
import type {
  NavigationRailConfig,
  NavigationRailIcon,
  NavigationRailAdapters,
  NavigationRailClassNames,
  NavigationRailSlots,
  NavigationRailLabels,
  NavigationRailFeatures,
  NavigationRailActionError,
} from '../types';
import { resolveNavigationRailClassNames } from '../lib/class-names';
import { resolveNavigationRailLabels } from '../lib/labels';

export interface NavigationRailProps {
  /** Navigation configuration */
  config: NavigationRailConfig;
  /** Optional adapters (routing, etc.) */
  adapters?: NavigationRailAdapters;
  /** Scroll position storage key */
  scrollPositionKey?: string;
  /** Maximum displayed items (default: 5) */
  maxDisplayedItems?: number;
  /** Labels (pass translated strings) */
  labels?: NavigationRailLabels;
  /** Optional feature flags */
  features?: NavigationRailFeatures;
  /** Called when an async navigation action rejects */
  onActionError?: (error: NavigationRailActionError) => void;
  /** Optional footer content (e.g., workspace switcher) */
  footer?: ReactNode;
  /** Class name overrides for every visual slot */
  classNames?: NavigationRailClassNames;
  /** Slot overrides (custom icons) */
  slots?: NavigationRailSlots;
}

function ScrollButton({ available, label, onScroll, icon: Icon, classNames }: {
  available: boolean;
  label: string;
  onScroll: () => void;
  icon: NavigationRailIcon;
  classNames: NavigationRailClassNames;
}) {
  // Never hide the currently focused control from the accessibility tree.
  const [focused, setFocused] = useState(false);
  const visible = available || focused;
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      aria-disabled={!available}
      aria-hidden={!visible}
      tabIndex={available ? 0 : -1}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onClick={available ? onScroll : undefined}
      className={cn(classNames.scrollButton, !visible && classNames.scrollButtonHidden)}
      data-visible={visible}
    >
      <Icon className={classNames.scrollButtonIcon} />
    </Button>
  );
}

/**
 * NavigationRail Component
 *
 * Desktop vertical navigation rail with scroll management, customization, and
 * overflow handling. Ships with token-driven styled defaults; provide
 * `classNames` to customize appearance, and `slots` to swap icons.
 *
 * @example
 * ```tsx
 * <NavigationRail
 *   config={{ items, customization, getItemBadge }}
 *   adapters={{ routing: { isActive, renderLink, onNavigate } }}
 *   classNames={{
 *     root: 'fixed start-0 top-8 bottom-0 w-20 hidden md:flex flex-col items-center py-3 z-40',
 *     nav: 'flex-1 flex flex-col items-center gap-2 overflow-y-auto',
 *     item: 'flex flex-col items-center w-16 rounded-lg',
 *     itemActive: 'text-primary',
 *     itemInactive: 'text-muted-foreground hover:text-foreground',
 *   }}
 *   footer={<WorkspaceSwitcher variant="desktop" />}
 * />
 * ```
 */
export function NavigationRail({
  config,
  adapters,
  scrollPositionKey = 'navigationRailScrollPosition',
  maxDisplayedItems = 5,
  labels,
  features,
  onActionError,
  footer,
  classNames,
  slots,
}: NavigationRailProps) {
  const [navElement, setNavElement] = useState<HTMLElement | null>(null);
  const { canScrollBackward, canScrollForward, scrollBackward, scrollForward } =
    useScrollOverflow(navElement);
  useScrollRestoration(navElement, { storageKey: scrollPositionKey });

  const { items, customization, getItemBadge } = config;

  const railRef = useRef<HTMLElement>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocusWithin, setIsFocusWithin] = useState(false);
  // Fine-pointer hover devices may hide the customize control until the rail
  // is hovered/focused; touch / no-hover devices keep it always visible.
  const hoverFinePointer = useMediaQuery('(hover: hover) and (pointer: fine)', {
    defaultValue: false,
  });

  const handleMouseEnter = useCallback(() => setIsHovered(true), []);
  const handleMouseLeave = useCallback(() => setIsHovered(false), []);
  const handleFocusWithin = useCallback(() => setIsFocusWithin(true), []);
  const handleBlurWithin = useCallback((event: FocusEvent<HTMLElement>) => {
    const next = event.relatedTarget;
    if (next instanceof Node && event.currentTarget.contains(next)) return;
    setIsFocusWithin(false);
  }, []);

  const ScrollUpIcon = slots?.scrollUpIcon ?? ChevronUp;
  const ScrollDownIcon = slots?.scrollDownIcon ?? ChevronDown;
  const showScrollButtons = features?.scrollButtons !== false;
  const showOverflow = features?.overflow !== false;
  const showCustomization = customization != null && items.length > 0;
  const customizeVisible =
    !hoverFinePointer || isHovered || isFocusWithin;
  const resolvedLabels = useMemo(() => resolveNavigationRailLabels(labels), [labels]);
  const resolvedClassNames = useMemo(
    () => resolveNavigationRailClassNames(classNames),
    [classNames]
  );

  const { displayedItems, moreItems } = useMemo(
    () => deriveNavLists(items, maxDisplayedItems),
    [items, maxDisplayedItems],
  );

  return (
    <aside
      ref={railRef}
      aria-label={resolvedLabels.root}
      className={resolvedClassNames.root}
      data-slot="navigation-rail"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={handleFocusWithin}
      onBlur={handleBlurWithin}
    >
      {showScrollButtons && (
        <ScrollButton
          available={canScrollBackward}
          label={resolvedLabels.scrollUp}
          onScroll={scrollBackward}
          icon={ScrollUpIcon}
          classNames={resolvedClassNames}
        />
      )}

      <nav
        ref={setNavElement}
        aria-label={resolvedLabels.navigation}
        className={resolvedClassNames.nav}
        data-slot="navigation-list"
      >
        {displayedItems.map((item) => (
          <NavItem
            key={item.id}
            item={item}
            badge={resolveNavItemBadge(item, getItemBadge)}
            routingAdapter={adapters?.routing}
            classNames={resolvedClassNames}
          />
        ))}

        {showOverflow && moreItems.length > 0 && (
          <MoreItemsPopover
            items={moreItems}
            routingAdapter={adapters?.routing}
            getItemBadge={getItemBadge}
            label={resolvedLabels.more}
            classNames={classNames}
            slots={slots}
            railRef={railRef}
          />
        )}

        {showCustomization && (
          <NavigationCustomizationPopover
            items={items}
            onReorder={customization.onReorder}
            onToggleVisibility={customization.onToggleVisibility}
            onTogglePinned={customization.onTogglePinned}
            onReset={customization.onReset}
            isVisible={customizeVisible}
            labels={resolvedLabels.customization}
            onActionError={onActionError}
            classNames={classNames}
            slots={slots}
            railRef={railRef}
          />
        )}
      </nav>

      {showScrollButtons && (
        <ScrollButton
          available={canScrollForward}
          label={resolvedLabels.scrollDown}
          onScroll={scrollForward}
          icon={ScrollDownIcon}
          classNames={resolvedClassNames}
        />
      )}

      {footer}
    </aside>
  );
}
