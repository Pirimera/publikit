import type {
  AppFieldDefinition,
  DefaultFilterConfig,
  FilterBarItem,
  FilterBarLayout,
  FilterOption,
} from '../types';

function formatOptionLabel(label: string): string {
  return label.charAt(0).toUpperCase() + label.slice(1).replace(/_/g, ' ');
}

/** Field options as `{ value, label }`; bare strings get a readable label. */
export function normalizeFieldOptions(
  options: readonly (string | FilterOption)[] | undefined
): FilterOption[] | undefined {
  return options?.map((option) =>
    typeof option === 'string' ? { value: option, label: formatOptionLabel(option) } : option
  );
}

/**
 * The options a bar item shows: limited by `visibleOptions` / `showAllOption`, with icons
 * and colours from the field's metadata when the option has none of its own.
 */
function itemOptions(
  field: AppFieldDefinition,
  config: DefaultFilterConfig
): FilterBarItem['options'] {
  const options = normalizeFieldOptions(field.options);
  if (!options) return undefined;

  const { visibleOptions, showAllOption } = config;
  const metadata = field.metadata;
  return options
    .filter((option) => !visibleOptions?.length || visibleOptions.includes(option.value))
    .filter((option) => showAllOption !== false || option.value !== 'all')
    .map((option) => {
      const result: FilterOption = { value: option.value, label: option.label };
      const icons = metadata?.optionIcons;
      const icon = option.icon ?? (icons && Object.prototype.hasOwnProperty.call(icons, option.value)
        ? icons[option.value] : undefined);
      if (icon) result.icon = icon;
      const color = option.color ?? metadata?.optionStyles?.[option.value];
      if (color) result.color = color;
      if (typeof option.badge === 'number') result.badge = option.badge;
      if (option.children?.length) result.children = option.children;
      return result;
    });
}

/** The bar's items in display order: by `order`, not by their place in the array. */
export function sortFilterItems(items: readonly FilterBarItem[]): FilterBarItem[] {
  return [...items].sort((a, b) => a.order - b.order);
}

/**
 * Bar items for a layout, numbered from 1 in layout order. Configs whose field is
 * missing are skipped.
 */
export function layoutToFilterItems(
  layout: readonly DefaultFilterConfig[],
  fields: readonly AppFieldDefinition[]
): FilterBarItem[] {
  const occurrences = new Map<string, number>();
  return [...layout]
    .sort((a, b) => a.order - b.order)
    .flatMap((config): FilterBarItem[] => {
      const field = fields.find((f) => f.id === config.fieldId);
      if (!field) {
        console.warn(`Field not found: ${config.fieldId}`);
        return [];
      }
      if (!field.allowedFilterTypes.includes(config.filterType)) return [];
      const occurrence = occurrences.get(field.id) ?? 0;
      occurrences.set(field.id, occurrence + 1);
      return [
        {
          // A host can immediately echo a reordered layout. Keep the focused handle mounted.
          id: `filter-${config.fieldId}-${occurrence}`,
          fieldId: config.fieldId,
          type: config.filterType,
          label: config.label || field.name,
          key: config.fieldId,
          options: itemOptions(field, config),
          placeholder: config.placeholder,
          order: 0,
          granularity: config.granularity,
          showNavigation: config.showNavigation,
          multiSelect: config.multiSelect,
          max: config.max,
          display: config.display,
        },
      ];
    })
    .map((item, index) => ({ ...item, order: index + 1 }));
}

/**
 * The bar's items as a layout a host can store. Labels equal to the field name are left
 * out so they follow the field's (translated) name; option visibility comes from the
 * config the item was built from.
 */
export function filterItemsToLayout(
  items: readonly FilterBarItem[],
  fields: readonly AppFieldDefinition[],
  sourceConfigs: readonly DefaultFilterConfig[]
): FilterBarLayout {
  return sortFilterItems(items).map((item, index): DefaultFilterConfig => {
    const field = fields.find((f) => f.id === item.fieldId);
    const source = sourceConfigs.find((c) => c.fieldId === item.fieldId);
    const config: DefaultFilterConfig = {
      fieldId: item.fieldId,
      filterType: item.type,
      order: index,
    };
    if (item.label && item.label !== field?.name) config.label = item.label;
    if (item.placeholder) config.placeholder = item.placeholder;
    if (item.granularity) config.granularity = item.granularity;
    if (item.showNavigation !== undefined) config.showNavigation = item.showNavigation;
    if (item.multiSelect !== undefined) config.multiSelect = item.multiSelect;
    if (item.max !== undefined) config.max = item.max;
    if (item.display) config.display = item.display;
    if (source?.visibleOptions) config.visibleOptions = source.visibleOptions;
    if (source?.showAllOption !== undefined) config.showAllOption = source.showAllOption;
    return config;
  });
}

/**
 * Puts the items in the order of `ids`, as the bar's sortable list reports it,
 * and renumbers `order` from 1. An item `ids` leaves out keeps its place after
 * the ones it names.
 */
export function applyFilterOrder(items: readonly FilterBarItem[], ids: string[]): FilterBarItem[] {
  const rank = new Map(ids.map((id, index) => [id, index]));
  return sortFilterItems(items)
    .map((item, index) => ({ item, index }))
    .sort((a, b) => (rank.get(a.item.id) ?? ids.length + a.index) - (rank.get(b.item.id) ?? ids.length + b.index))
    .map(({ item }, index) => ({ ...item, order: index + 1 }));
}
