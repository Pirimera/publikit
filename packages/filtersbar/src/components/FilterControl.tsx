import type { ReactNode } from 'react';
import { cn } from '@publikit/utils';
import {
  Cascader,
  DatePicker,
  MultiSelect,
  MultiToggle,
  Rating,
  SearchInput,
  Select,
  SelectClear,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  TagInput,
  TreeSelect,
  type DateLocale,
  type DateRange,
} from '@publikit/ui';
import type { AppFieldDefinition, DateGranularity, FilterBarItem, FilterOption } from '../types';
import type { FiltersBarInputLabels } from '../labels';

const SEARCH_DEBOUNCE_MS = 300;

type FieldMetadata = AppFieldDefinition['metadata'];

/**
 * Row content of a `select` / `multiSelect` option: the field's `renderOption`, else the
 * option icon (coloured by `optionColors`), else a colour dot, else the label alone.
 */
function renderOptionContent(
  option: Pick<FilterOption, 'value' | 'label' | 'icon'>,
  metadata: FieldMetadata
): ReactNode {
  if (metadata?.renderOption) {
    return metadata.renderOption(option.value);
  }

  const colorClass = metadata?.optionColors?.[option.value];
  const { icon: Icon } = option;

  let marker: ReactNode = null;
  if (typeof Icon === 'string') {
    marker = <span aria-hidden>{Icon}</span>;
  } else if (Icon) {
    marker = <Icon className={cn('h-3.5 w-3.5 shrink-0', colorClass)} />;
  } else if (colorClass) {
    marker = <span aria-hidden className={cn('h-2 w-2 shrink-0 rounded-full', colorClass)} />;
  }

  if (!marker) return option.label;

  return (
    <span className="flex min-w-0 items-center gap-2">
      {marker}
      <span className="truncate">{option.label}</span>
    </span>
  );
}

/** Whether options need custom row content beyond the default icon + label. */
function hasCustomOptionContent(metadata: FieldMetadata): boolean {
  return Boolean(metadata?.renderOption || metadata?.optionColors);
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function asStringOrArray(value: unknown): string | string[] {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.filter((v): v is string => typeof v === 'string');
  return [];
}

function asStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((v): v is string => typeof v === 'string');
  if (typeof value === 'string' && value) return [value];
  return [];
}

function asDate(value: unknown): Date | undefined {
  return value instanceof Date && Number.isFinite(value.getTime()) ? value : undefined;
}

function asDateRange(value: unknown): DateRange | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const range = value as { from?: Date; to?: Date };
  const from = asDate(range.from);
  return from ? { from, to: asDate(range.to) } : undefined;
}

function asNumber(value: unknown): number | undefined {
  return typeof value === 'number' ? value : undefined;
}

interface FilterControlProps {
  item: FilterBarItem;
  field: AppFieldDefinition | undefined;
  /** The item's current value in the filter state. */
  value: unknown;
  onChange: (value: unknown) => void;
  labels: FiltersBarInputLabels;
  locale?: DateLocale;
  dateGranularity?: DateGranularity;
}

/** The input for one bar item, picked by its `type`. */
export function FilterControl({
  item,
  field,
  value: filterValue,
  onChange: update,
  labels,
  locale,
  dateGranularity,
}: FilterControlProps) {
  const metadata = field?.metadata;
  const granularity: DateGranularity = dateGranularity ?? item.granularity ?? 'day';

  const dateLabels = {
    placeholder: item.placeholder || item.label,
    previous: labels.previous,
    next: labels.next,
  };

  switch (item.type) {
    case 'search':
      return (
        <SearchInput
          value={asString(filterValue)}
          onValueChange={update}
          aria-label={item.label}
          debounceMs={SEARCH_DEBOUNCE_MS}
          variant="pill"
          className="w-48"
          labels={{ placeholder: item.placeholder || labels.search, clear: labels.clearFilter }}
        />
      );

    case 'dateRange':
      return (
        <DatePicker
          mode="range"
          numberOfMonths={1}
          value={asDateRange(filterValue)}
          onChange={update}
          granularity={granularity}
          showNavigation={item.showNavigation !== false}
          locale={locale}
          variant="pill"
          labels={dateLabels}
        />
      );

    case 'dateSingle':
      return (
        <DatePicker
          value={asDate(filterValue)}
          onChange={update}
          granularity={granularity}
          showNavigation={item.showNavigation !== false}
          locale={locale}
          variant="pill"
          classNames={{ trigger: 'min-w-[120px]' }}
          labels={dateLabels}
        />
      );

    case 'pill':
      return (
        <MultiToggle
          options={item.options || []}
          value={asStringOrArray(filterValue)}
          onValueChange={update}
          variant="pill"
          selectionMode={item.multiSelect !== false ? 'multiple' : 'single'}
          aria-label={item.label}
        />
      );

    case 'select': {
      const value = asString(filterValue) || null;
      return (
        <div className="flex items-center gap-0.5">
          <Select
            items={item.options ?? []}
            value={value}
            onValueChange={(next) => update(next ?? undefined)}
          >
            <SelectTrigger variant="pill" aria-label={item.label} className="min-w-36">
              <SelectValue placeholder={item.placeholder || item.label || labels.select} />
            </SelectTrigger>
            <SelectContent>
              {(item.options || []).map((option) => (
                <SelectItem key={option.value} value={option.value} label={option.label}>
                  {renderOptionContent(option, metadata)}
                </SelectItem>
              ))}
            </SelectContent>
            <SelectClear aria-label={labels.clearFilter} />
          </Select>
        </div>
      );
    }

    case 'chips':
      return (
        <TagInput
          aria-label={item.label}
          value={asStringArray(filterValue)}
          onValueChange={update}
          variant="pill"
          labels={{
            placeholder: item.placeholder || labels.typeAndPressEnter,
            removeTag: labels.removeTag,
          }}
        />
      );

    case 'multiSelect':
      return (
        <MultiSelect
          options={item.options || []}
          value={asStringArray(filterValue)}
          onValueChange={update}
          variant="pill"
          displayMode={item.display ?? 'count'}
          icon={metadata?.icon}
          renderOption={
            hasCustomOptionContent(metadata)
              ? (option) =>
                  renderOptionContent(
                    { value: option.value, label: option.label ?? option.value, icon: option.icon },
                    metadata
                  )
              : undefined
          }
          aria-label={item.label}
          labels={{
            placeholder: item.placeholder || item.label || labels.selectItems,
            empty: labels.noMatches,
            selectedCount: labels.selectedCount,
            clear: labels.clearFilter,
          }}
          maxVisibleValues={2}
          showCheckboxes
        />
      );

    case 'rating': {
      const maxRating = item.max ?? 5;
      return (
        <Rating
          value={asNumber(filterValue)}
          max={maxRating}
          onValueChange={update}
          labels={{ item: labels.rateOutOf }}
          aria-label={item.label}
        />
      );
    }

    case 'cascadeSelect':
      return (
        <Cascader
          aria-label={item.label}
          options={item.options || []}
          value={asString(filterValue) || undefined}
          onValueChange={update}
          variant="pill"
          labels={{ placeholder: item.placeholder || item.label || labels.select }}
        />
      );

    case 'treeSelect': {
      const treeLabels = {
        placeholder: item.placeholder || item.label || labels.select,
        selectedCount: labels.selectedCount,
      };
      return item.multiSelect !== false ? (
        <TreeSelect
          aria-label={item.label}
          selectionMode="multiple"
          options={item.options || []}
          value={asStringArray(filterValue)}
          onValueChange={update}
          variant="pill"
          labels={treeLabels}
        />
      ) : (
        <TreeSelect
          aria-label={item.label}
          options={item.options || []}
          value={asString(filterValue) || undefined}
          onValueChange={update}
          variant="pill"
          labels={treeLabels}
        />
      );
    }

    default: {
      const exhaustive: never = item.type;
      return exhaustive;
    }
  }
}
