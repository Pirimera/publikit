import type {
  CustomizationLabels,
  NavigationRailLabels,
  ResolvedCustomizationLabels,
  ResolvedNavigationRailLabels,
} from '../types';

export const DEFAULT_NAVIGATION_RAIL_LABELS: ResolvedNavigationRailLabels = {
  root: 'Navigation rail',
  navigation: 'Primary navigation',
  scrollUp: 'Scroll up',
  scrollDown: 'Scroll down',
  more: 'More items',
  customization: {
    title: 'Customize Navigation',
    description: 'Drag to reorder, toggle visibility and pinning',
    reset: 'Reset',
    reorder: (name) => `Reorder ${name}`,
    pin: (name) => `Pin ${name}`,
    show: (name) => `Show ${name}`,
    dragInstructions:
      'To pick up an item, press Space or Enter. Use the arrow keys to move it, Space or Enter to drop it, or Escape to cancel.',
    dragStart: (name) => `Picked up ${name}.`,
    dragOver: (name, overName) => `${name} is over ${overName}.`,
    dragEnd: (name, overName) => `${name} was dropped over ${overName}.`,
    dragCancel: (name) => `Moving ${name} was cancelled.`,
  },
};

function pickDefined<T extends object>(defaults: T, overrides?: Partial<T>): T {
  const result = { ...defaults };
  if (!overrides) return result;
  for (const key of Object.keys(overrides) as (keyof T)[]) {
    const value = overrides[key];
    if (value !== undefined && value !== '') result[key] = value as T[keyof T];
  }
  return result;
}

export function resolveCustomizationLabels(
  labels?: CustomizationLabels,
): ResolvedCustomizationLabels {
  return pickDefined(DEFAULT_NAVIGATION_RAIL_LABELS.customization, labels);
}

export function resolveNavigationRailLabels(
  labels?: NavigationRailLabels,
): ResolvedNavigationRailLabels {
  const { customization, ...rest } = labels ?? {};
  const { customization: defaultCustomization, ...defaults } = DEFAULT_NAVIGATION_RAIL_LABELS;
  void defaultCustomization;
  return {
    ...pickDefined(defaults, rest),
    customization: resolveCustomizationLabels(customization),
  };
}
