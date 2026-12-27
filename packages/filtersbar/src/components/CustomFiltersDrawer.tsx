import { useCallback, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Button,
  DrawerSection,
  ExpandableDrawer,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  type DateLocale,
} from '@publikit/ui';
import { Pencil, Pin, Trash2 } from 'lucide-react';
import { cn } from '@publikit/utils';
import {
  RuleBuilder,
  bindRuleGroupHandlers,
  createNewGroup,
  updateGroupById,
  type Field,
} from '@publikit/rulebuilder';
import type { CustomFilter, FilterColor } from '../types';
import { filterColors, filterConditions, isCustomFilterSavable } from '../lib/custom-filters';
import { formatLabel, type FiltersBarLabels } from '../labels';

interface CustomFiltersDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customFilters: CustomFilter[];
  activeFilterIds: string[];
  /** Commits the whole list; each create, edit and delete saves at once. */
  onSave: (filters: CustomFilter[]) => void;
  onToggleActive: (filterId: string) => void;
  onTogglePin?: (filter: CustomFilter) => void;
  pinnedFilterIds?: string[];
  fields: Field[];
  locale?: DateLocale;
  labels: Pick<FiltersBarLabels, 'customDrawer' | 'colors' | 'ruleBuilder'>;
}

// The draft needs no persistent ID during render. randomUUID is unavailable in
// non-secure previews, while getRandomValues also works in those contexts.
function newFilterId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return 'filter-' + Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

const createNewFilter = (): CustomFilter => ({
  id: '',
  name: '',
  color: 'blue',
  groups: [createNewGroup()],
});

export function CustomFiltersDrawer({
  open,
  onOpenChange,
  customFilters,
  activeFilterIds,
  onSave,
  onToggleActive,
  onTogglePin,
  pinnedFilterIds = [],
  fields,
  locale,
  labels,
}: CustomFiltersDrawerProps) {
  const l = labels.customDrawer;
  const nameId = useId();
  const nameInput = useRef<HTMLInputElement>(null);
  const [editingFilter, setEditingFilter] = useState<CustomFilter>(createNewFilter);
  const [isCreating, setIsCreating] = useState(true);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);

  const cancelDelete = useRef<HTMLButtonElement>(null);
  const returnToRow = useRef<HTMLLIElement | null>(null);

  useLayoutEffect(() => {
    if (confirmingDeleteId !== null) cancelDelete.current?.focus();
    else returnToRow.current?.querySelector<HTMLButtonElement>('[data-delete-filter]')?.focus();
    returnToRow.current = null;
  }, [confirmingDeleteId]);

  const resetEditor = useCallback(() => {
    setEditingFilter(createNewFilter());
    setIsCreating(true);
  }, []);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      resetEditor();
      setConfirmingDeleteId(null);
    }
    onOpenChange(nextOpen);
  };

  const canSaveFilter = isCustomFilterSavable(editingFilter, fields);
  const handleSaveFilter = () => {
    if (!canSaveFilter) return;
    const saved = {
      ...editingFilter,
      id: isCreating ? newFilterId() : editingFilter.id,
      name: editingFilter.name.trim(),
    };
    onSave(isCreating
      ? [...customFilters, saved]
      : customFilters.map((f) => (f.id === saved.id ? saved : f)));
    nameInput.current?.focus();
    resetEditor();
  };

  const handleDeleteFilter = (filterId: string) => {
    onSave(customFilters.filter((f) => f.id !== filterId));
    setConfirmingDeleteId(null);
    if (editingFilter.id === filterId) resetEditor();
    nameInput.current?.focus();
  };

  const ruleHandlers = useMemo(
    () =>
      bindRuleGroupHandlers((groupId, update) => {
        setEditingFilter((prev) => ({
          ...prev,
          groups: updateGroupById(prev.groups, groupId, update),
        }));
      }),
    []
  );

  return (
    <ExpandableDrawer
      open={open}
      onOpenChange={handleOpenChange}
      title={l.title}
      titleSrOnly={false}
      storageKey="publikit.filtersbar.custom-filters"
      labels={{ close: l.close }}
    >
      <div className="space-y-6 px-5 py-4">
        <p className="text-sm text-muted-foreground">{l.description}</p>

        <DrawerSection title={isCreating ? l.createNewFilter : l.editFilter}>
          <div className="space-y-4">
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-[min(12rem,100%)] flex-1 space-y-1.5">
                <Label htmlFor={nameId} className="text-xs text-muted-foreground">
                  {l.filterName}
                </Label>
                <Input
                  ref={nameInput}
                  id={nameId}
                  value={editingFilter.name}
                  onChange={(e) => setEditingFilter({ ...editingFilter, name: e.target.value })}
                  placeholder={l.filterNamePlaceholder}
                />
              </div>
              <div className="w-36 space-y-1.5">
                <Label className="text-xs text-muted-foreground">{l.color}</Label>
                <Select
                  items={filterColors.map(({ value }) => ({ value, label: labels.colors[value] }))}
                  value={editingFilter.color}
                  onValueChange={(value) => {
                    if (value) setEditingFilter({ ...editingFilter, color: value });
                  }}
                >
                  <SelectTrigger aria-label={l.color}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {filterColors.map((color) => (
                      <SelectItem key={color.value} value={color.value} label={labels.colors[color.value]}>
                        <span className="flex items-center gap-2">
                          <span aria-hidden className={cn('h-3 w-3 rounded-full', color.class)} />
                          {labels.colors[color.value]}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">{l.filterRules}</Label>
              <div className="rounded-lg bg-foreground/5 p-3">
                <RuleBuilder
                  groups={editingFilter.groups}
                  fields={fields}
                  locale={locale}
                  conditionsByType={filterConditions}
                  labels={labels.ruleBuilder}
                  {...ruleHandlers}
                  onAddGroup={() =>
                    setEditingFilter((prev) =>
                      prev.groups.length === 0 ? { ...prev, groups: [createNewGroup()] } : prev
                    )
                  }
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              {!isCreating && (
                <Button variant="outline" size="sm" onClick={resetEditor}>
                  {l.cancel}
                </Button>
              )}
              <Button size="sm" onClick={handleSaveFilter} disabled={!canSaveFilter}>
                {isCreating ? l.createFilter : l.saveChanges}
              </Button>
            </div>
          </div>
        </DrawerSection>

        <DrawerSection title={l.savedFilters}>
          {customFilters.length === 0 ? (
            <div className="rounded-lg bg-foreground/5 px-4 py-8 text-center">
              <p className="text-sm font-medium text-muted-foreground">{l.noFiltersCreated}</p>
              <p className="mt-1 text-xs text-muted-foreground">{l.createFirstFilter}</p>
            </div>
          ) : (
            <ul className="space-y-2">
              {customFilters.map((filter) => {
                const color = filterColors.find((c) => c.value === (filter.color as FilterColor));
                const isActive = activeFilterIds.includes(filter.id);
                const isPinned = pinnedFilterIds.includes(filter.id);
                const name = { name: filter.name };

                if (confirmingDeleteId === filter.id) {
                  return (
                    <li
                      key={filter.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-destructive/10 p-3"
                    >
                      <span className="min-w-0 text-sm wrap-anywhere">{formatLabel(l.confirmDelete, name)}</span>
                      <span className="flex flex-wrap items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          ref={cancelDelete}
                          onClick={(event) => {
                            returnToRow.current = event.currentTarget.closest('li');
                            setConfirmingDeleteId(null);
                          }}
                        >
                          {l.cancel}
                        </Button>
                        <Button data-agent-confirm="" variant="destructive" size="sm" onClick={() => handleDeleteFilter(filter.id)}>
                          {l.confirmDeleteAction}
                        </Button>
                      </span>
                    </li>
                  );
                }

                return (
                  <li
                    key={filter.id}
                    className={cn(
                      'flex flex-wrap items-center justify-between gap-3 rounded-lg p-3 transition-colors motion-reduce:transition-none',
                      isActive ? (color?.fillClass ?? 'bg-muted') : 'bg-foreground/5'
                    )}
                  >
                    <span className="flex min-w-0 max-w-full items-center gap-3">
                      <Switch
                        checked={isActive}
                        onCheckedChange={() => onToggleActive(filter.id)}
                        aria-label={formatLabel(l.applyFilter, name)}
                      />
                      <span aria-hidden className={cn('h-2.5 w-2.5 shrink-0 rounded-full', color?.class)} />
                      <span className="truncate text-sm font-medium">{filter.name}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1">
                      {onTogglePin && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className={cn(isPinned && 'text-primary')}
                          onClick={() => onTogglePin(filter)}
                          aria-label={formatLabel(isPinned ? l.unpinFilter : l.pinFilter, name)}
                          aria-pressed={isPinned}
                        >
                          <Pin className={cn('h-3.5 w-3.5', isPinned && 'fill-current')} />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => {
                          setConfirmingDeleteId(null);
                          setEditingFilter(filter);
                          nameInput.current?.focus();
                          setIsCreating(false);
                        }}
                        aria-label={formatLabel(l.editFilterNamed, name)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        data-delete-filter=""
                        onClick={() => setConfirmingDeleteId(filter.id)}
                        aria-label={formatLabel(l.deleteFilter, name)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </DrawerSection>
      </div>
    </ExpandableDrawer>
  );
}
