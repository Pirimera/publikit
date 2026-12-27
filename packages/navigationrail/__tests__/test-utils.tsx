import type { NavigationItem, NavigationRailConfig } from '../src/types';

export function MockIcon({ className }: { className?: string }) {
  return <svg data-testid="mock-icon" className={className} aria-hidden="true" />;
}

export function createNavItem(
  overrides: Partial<NavigationItem> & Pick<NavigationItem, 'id' | 'name' | 'href'>
): NavigationItem {
  return {
    icon: MockIcon,
    visible: true,
    pinned: false,
    ...overrides,
  };
}

export function createNavConfig(
  items: NavigationItem[],
  overrides: Partial<NavigationRailConfig> = {},
): NavigationRailConfig {
  return {
    items,
    customization: {
      onReorder: () => Promise.resolve(),
      onToggleVisibility: () => Promise.resolve(),
      onTogglePinned: () => Promise.resolve(),
      onReset: () => Promise.resolve(),
    },
    ...overrides,
  };
}
