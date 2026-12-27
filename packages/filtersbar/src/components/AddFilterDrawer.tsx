import { useId, useMemo, useState } from 'react';
import {
  Button,
  ExpandableDrawer,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@publikit/ui';
import {
  Calendar,
  CalendarDays,
  FolderTree,
  Hash,
  Layers,
  List,
  ListChecks,
  Search,
  Star,
  Tag,
} from 'lucide-react';
import type { AppFieldDefinition, FilterBarItem, FilterBarItemType, FilterIcon } from '../types';
import { formatLabel, type FiltersBarLabels } from '../labels';

const filterTypeIcons: Record<FilterBarItemType, FilterIcon> = {
  search: Search,
  dateRange: CalendarDays,
  dateSingle: Calendar,
  pill: Tag,
  select: List,
  chips: Hash,
  multiSelect: ListChecks,
  rating: Star,
  cascadeSelect: Layers,
  treeSelect: FolderTree,
};

interface AddFilterDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fields: AppFieldDefinition[];
  usedFieldIds: string[];
  onSave: (item: Omit<FilterBarItem, 'id' | 'order'>) => void;
  editingItem?: FilterBarItem | null;
  /** Changes on every opening, so the form starts from the item being edited. */
  session: number;
  /** BCP 47 tag for list formatting (e.g. the date-fns locale code). */
  localeCode?: string;
  labels: Pick<FiltersBarLabels, 'addDrawer' | 'filterTypes'>;
}

export function AddFilterDrawer({ open, onOpenChange, session, labels, editingItem, ...formProps }: AddFilterDrawerProps) {
  const l = labels.addDrawer;
  return (
    <ExpandableDrawer
      open={open}
      onOpenChange={onOpenChange}
      title={editingItem ? l.titleEdit : l.titleAdd}
      titleSrOnly={false}
      storageKey="publikit.filtersbar.add-filter"
    >
      <AddFilterForm
        key={session}
        {...formProps}
        editingItem={editingItem}
        labels={labels}
        onClose={() => onOpenChange(false)}
      />
    </ExpandableDrawer>
  );
}

function AddFilterForm({
  fields,
  usedFieldIds,
  onSave,
  editingItem,
  localeCode,
  labels,
  onClose,
}: Omit<AddFilterDrawerProps, 'open' | 'onOpenChange' | 'session'> & { onClose: () => void }) {
  const l = labels.addDrawer;
  const id = useId();
  const isEditing = !!editingItem;
  const [selectedFieldId, setSelectedFieldId] = useState(editingItem?.fieldId ?? '');
  const [selectedFilterType, setSelectedFilterType] = useState<FilterBarItemType | ''>(editingItem?.type ?? '');
  const [customLabel, setCustomLabel] = useState(editingItem?.label ?? '');
  const [placeholder, setPlaceholder] = useState(editingItem?.placeholder ?? '');

  const availableFields = useMemo(
    () => fields.filter((field) =>
      field.allowedFilterTypes.length > 0 && (field.id === editingItem?.fieldId || !usedFieldIds.includes(field.id))
    ),
    [fields, usedFieldIds, editingItem?.fieldId]
  );
  const selectedField = availableFields.find((f) => f.id === selectedFieldId);

  const typeList = useMemo(() => {
    if (!selectedField) return '';
    const names = selectedField.allowedFilterTypes.map((type) => labels.filterTypes[type]);
    return new Intl.ListFormat(localeCode, { type: 'conjunction' }).format(names);
  }, [selectedField, labels.filterTypes, localeCode]);

  const allowed = selectedField && selectedFilterType && selectedField.allowedFilterTypes.includes(selectedFilterType);
  const handleSave = () => {
    if (!selectedField || !selectedFilterType || !allowed) return;
    // Settings the form does not show survive an edit that keeps the filter type.
    const kept =
      editingItem && editingItem.type === selectedFilterType
        ? {
            granularity: editingItem.granularity,
            showNavigation: editingItem.showNavigation,
            multiSelect: editingItem.multiSelect,
            max: editingItem.max,
            display: editingItem.display,
          }
        : {};

    onSave({
      fieldId: selectedField.id,
      type: selectedFilterType,
      label: customLabel.trim() || selectedField.name,
      key: selectedField.id,
      placeholder: placeholder.trim() || undefined,
      ...kept,
    });
    onClose();
  };

  return (
    <div className="space-y-5 px-5 py-4">
      <p className="text-sm text-muted-foreground">{isEditing ? l.descriptionEdit : l.descriptionAdd}</p>

      <div className="space-y-2">
        <Label htmlFor={`${id}-field`}>{l.field}</Label>
        <Select
          items={availableFields.map((field) => ({ value: field.id, label: field.name }))}
          value={selectedFieldId || null}
          onValueChange={(value) => {
            setSelectedFieldId(value ?? '');
            setSelectedFilterType('');
            setCustomLabel('');
          }}
          disabled={isEditing}
        >
          <SelectTrigger id={`${id}-field`}>
            <SelectValue placeholder={l.selectField} />
          </SelectTrigger>
          <SelectContent>
            {availableFields.map((field) => (
              <SelectItem key={field.id} value={field.id}>
                {field.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {selectedField && (
          <p className="text-xs text-muted-foreground">{formatLabel(l.allowedFilterTypes, { types: typeList })}</p>
        )}
      </div>

      {selectedField && (
        <div className="space-y-2">
          <Label htmlFor={`${id}-type`}>{l.filterType}</Label>
          <Select
            items={selectedField.allowedFilterTypes.map((type) => ({ value: type, label: labels.filterTypes[type] }))}
            value={selectedFilterType || null}
            onValueChange={(value) => setSelectedFilterType((value ?? '') as FilterBarItemType | '')}
          >
            <SelectTrigger id={`${id}-type`}>
              <SelectValue placeholder={l.selectFilterType} />
            </SelectTrigger>
            <SelectContent>
              {selectedField.allowedFilterTypes.map((type) => {
                const Icon = filterTypeIcons[type];
                return (
                  <SelectItem key={type} value={type} label={labels.filterTypes[type]}>
                    <span className="flex items-center gap-2">
                      <Icon className="h-4 w-4" aria-hidden />
                      {labels.filterTypes[type]}
                    </span>
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </div>
      )}

      {selectedField && selectedFilterType && (
        <>
          <div className="space-y-2">
            <Label htmlFor={`${id}-label`}>{l.label}</Label>
            <Input
              id={`${id}-label`}
              value={customLabel}
              onChange={(e) => setCustomLabel(e.target.value)}
              placeholder={selectedField.name}
              aria-describedby={`${id}-label-hint`}
            />
            <p id={`${id}-label-hint`} className="text-xs text-muted-foreground">
              {formatLabel(l.labelHint, { name: selectedField.name })}
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor={`${id}-placeholder`}>{l.placeholder}</Label>
            <Input
              id={`${id}-placeholder`}
              value={placeholder}
              onChange={(e) => setPlaceholder(e.target.value)}
              placeholder={l.placeholderText}
            />
          </div>
        </>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button variant="outline" size="sm" onClick={onClose}>
          {l.cancel}
        </Button>
        <Button size="sm" onClick={handleSave} disabled={!allowed}>
          {isEditing ? l.saveChanges : l.addFilter}
        </Button>
      </div>
    </div>
  );
}
