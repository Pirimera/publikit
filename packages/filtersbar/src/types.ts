import type { ComponentType, ReactNode } from 'react';
import type { DateLocale, DateRange, DatePickerGranularity } from '@publikit/ui';
import type {
  Field as RuleBuilderField,
  Rule,
  RuleBuilderFieldType,
  RuleGroup,
} from '@publikit/rulebuilder';
import type { FiltersBarLabelsInput } from './labels';

/** Option / field icon: a component taking `className`. */
export type FilterIcon = ComponentType<{ className?: string }>;

// Filter field types supported by @publikit/rulebuilder.
export type FilterFieldType = RuleBuilderFieldType;

// Filter bar item types
export type FilterBarItemType =
  | 'dateRange'
  | 'dateSingle'
  | 'pill'
  | 'select'
  | 'search'
  | 'chips'
  | 'multiSelect'
  | 'rating'
  | 'cascadeSelect'
  | 'treeSelect';

/** How a `multiSelect` filter shows its selection: a count (default) or the chosen values. */
export type MultiSelectFilterDisplay = 'count' | 'badges';

// Filter option
export interface FilterOption {
  value: string;
  label: string;
  /** A component, or a short text / emoji printed before the label (decorative). */
  icon?: FilterIcon | string;
  color?: {
    background?: string;
    text?: string;
    border?: string;
    hoverBackground?: string;
  };
  badge?: number;
  /** Nested options; rendered as a tree by `treeSelect`, ignored by flat filter types. */
  children?: FilterOption[];
}

// Filter fields use the package contract directly to prevent type drift.
export type FilterField = RuleBuilderField;

// Custom filter rules and groups are the rule builder's own schema.
export type FilterRule = Rule;
export type FilterGroup = RuleGroup;

/** Custom filter colour; display names come from `FiltersBarLabels.colors`. */
export type FilterColor = 'blue' | 'green' | 'purple' | 'orange' | 'red' | 'pink';

// Custom filter definition
export interface CustomFilter {
  id: string;
  name: string;
  color: string;
  groups: FilterGroup[];
  pinned?: boolean;
}

// Filter state: field ids (item keys) are dynamic keys.
export interface FilterState {
  /** Saved custom filter definitions; only those in `activeCustomFilterIds` narrow the list. */
  customFilters?: CustomFilter[];
  /** Ids of the custom filters currently applied (combined with AND). */
  activeCustomFilterIds?: string[];
  dateRange?: DateRange;
  search?: string;
  [key: string]: unknown;
}

// Date filters use the base DatePicker period units.
export type DateGranularity = DatePickerGranularity;

/**
 * App Field Definition
 * Defines a database field that can be used as a filter
 */
export interface AppFieldDefinition {
  id: string;                    // Field ID (matches DB column name)
  name: string;                  // Display name
  type: FilterFieldType;         // Field data type
  allowedFilterTypes: FilterBarItemType[];  // Which filter UI types can be used for this field
  options?: (string | FilterOption)[];  // For select/tags fields - available options
  metadata?: {
    /** Field icon, shown on `multiSelect` triggers. */
    icon?: FilterIcon;
    /** Merged into options; `select` / `multiSelect` render them before the label. */
    optionIcons?: Record<string, FilterIcon>;
    /** Class names: colour the option icon, or a dot when the option has no icon. */
    optionColors?: Record<string, string>;
    optionStyles?: Record<string, { background?: string; text?: string; border?: string }>;
    /** Replaces the option row content of `select` / `multiSelect`. */
    renderOption?: (value: string) => ReactNode;
    // Generic metadata
    [key: string]: unknown;
  };
}

/**
 * Default Filter Configuration
 * Defines a default filter (field + filter type) for an app
 */
export interface DefaultFilterConfig {
  fieldId: string;              // Which field to filter
  filterType: FilterBarItemType; // Which filter UI type to use
  label?: string;                // Custom label (optional, uses field name if not provided)
  placeholder?: string;          // Placeholder text
  order: number;                // Display order
  granularity?: DateGranularity; // For date filters: day, month, or year selection
  showNavigation?: boolean;      // For date filters: show prev/next navigation arrows (default: true)
  multiSelect?: boolean;         // For pill filters: single select (false) or multi select (true, default)
  visibleOptions?: string[];     // Only show these option values (if not provided, show all)
  showAllOption?: boolean;       // Whether to show "All" option (default: true for pills)
  max?: number;                  // For rating filters: the number of stars (default: 5)
  display?: MultiSelectFilterDisplay; // For multiSelect filters: selection display (default: count)
}

/** Serializable bar layout: its items in order, as default filter configs. */
export type FilterBarLayout = DefaultFilterConfig[];

// Filters bar configuration (field-based only)
export interface FiltersBarConfig {
  appId?: string;
  fields?: AppFieldDefinition[];
  defaultFilters?: DefaultFilterConfig[];
  /** A saved layout (e.g. the user's); replaces `defaultFilters` while set. */
  initialLayout?: FilterBarLayout;
  /** Called with the new layout after every add, edit, remove or move in edit mode. */
  onLayoutChange?: (layout: FilterBarLayout) => void;
  initialFilters?: Partial<FilterState>;
  onFiltersChange?: (filters: FilterState) => void;
  /** Overrides the period unit of every date filter item (e.g. following a calendar view). */
  dateGranularity?: DateGranularity;
}

// Filter bar item
export interface FilterBarItem {
  id: string;
  fieldId: string;
  type: FilterBarItemType;
  label: string;
  key: string;
  options?: FilterOption[];
  placeholder?: string;
  order: number;
  multiSelect?: boolean;
  granularity?: DateGranularity;
  showNavigation?: boolean;
  /** Rating filters: the number of stars (default 5). */
  max?: number;
  /** `multiSelect` filters: selection display (default `count`). */
  display?: MultiSelectFilterDisplay;
}

export interface FiltersBarProps {
  config?: FiltersBarConfig;
  className?: string;
  /** UI copy; unspecified entries fall back to `DEFAULT_FILTERS_BAR_LABELS`. */
  labels?: FiltersBarLabelsInput;
  /** date-fns locale for date inputs. */
  locale?: DateLocale;
  /** Custom filter ids currently pinned by the host. */
  pinnedFilterIds?: string[];
  /** Pin toggle; omit to hide pin controls. */
  onTogglePin?: (filter: CustomFilter) => void;
  /**
   * Applied custom filter ids, when the host controls them (e.g. a pinned chip elsewhere
   * toggles a filter). Omit to let the bar keep them in its own state.
   */
  activeCustomFilterIds?: string[];
  /** Called whenever the bar changes the applied custom filters. */
  onActiveCustomFilterIdsChange?: (ids: string[]) => void;
}
