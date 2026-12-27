import { useState, useCallback, useMemo, useRef, memo, type RefObject } from 'react';
import { Edit, GripVertical, RotateCcw, Pin } from 'lucide-react';
import {
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
  ScrollArea,
  SortableList,
  SortableListHandle,
  SortableListItem,
  Switch,
  type SortableListMessage,
} from '@publikit/ui';
import { cn } from '@publikit/utils';
import { resolveNavigationRailClassNames } from '../lib/class-names';
import { resolveCustomizationLabels } from '../lib/labels';
import { useRailPopover } from '../lib/rail-anchor';
import type {
  NavigationItem,
  NavigationRailCustomization,
  CustomizationLabels,
  ResolvedCustomizationLabels,
  NavigationRailClassNames,
  NavigationRailSlots,
  NavigationRailActionError,
} from '../types';

export type { CustomizationLabels };

export interface NavigationCustomizationPopoverProps extends NavigationRailCustomization {
  items: NavigationItem[];
  isVisible?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Optional labels for i18n - pass translated strings directly */
  labels?: CustomizationLabels;
  onActionError?: (error: NavigationRailActionError) => void;
  /** Overrides merged onto the package defaults. */
  classNames?: NavigationRailClassNames;
  slots?: NavigationRailSlots;
  /** The rail element: the popover opens past its edge instead of over it. */
  railRef?: RefObject<HTMLElement | null>;
}

interface SortableItemProps {
  item: NavigationItem;
  saving: boolean;
  onToggleVisibility: (itemId: string) => void;
  onTogglePinned: (itemId: string) => void;
  labels: ResolvedCustomizationLabels;
  classNames?: NavigationRailClassNames;
  slots?: NavigationRailSlots;
}

const SortableItem = memo(function SortableItem({
  item,
  saving,
  onToggleVisibility,
  onTogglePinned,
  labels,
  classNames,
  slots,
}: SortableItemProps) {
  const Icon = item.icon;
  const GripIcon = slots?.gripIcon ?? GripVertical;
  const PinIcon = slots?.pinIcon ?? Pin;

  return (
    <SortableListItem
      value={item.id}
      className={({ grabbed }) =>
        cn(classNames?.customizeRow, grabbed && classNames?.customizeRowDragging)
      }
    >
      <SortableListHandle
        render={<Button type="button" variant="ghost" size="icon-sm" />}
        aria-disabled={saving}
        aria-label={labels.reorder(item.name)}
        className={classNames?.customizeGrip}
      >
        <GripIcon className={classNames?.customizeGripIcon} aria-hidden />
      </SortableListHandle>

      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={() => onTogglePinned(item.id)}
        className={cn(
          classNames?.customizePinButton,
          item.pinned === true && classNames?.customizePinButtonActive
        )}
        data-pinned={item.pinned === true}
        aria-label={labels.pin(item.name)}
        aria-disabled={saving}
        aria-pressed={item.pinned === true}
      >
        <PinIcon className={classNames?.customizePinIcon} aria-hidden />
      </Button>

      <Icon className={classNames?.customizeRowIcon} aria-hidden />
      <span dir="auto" className={classNames?.customizeRowLabel}>{item.name}</span>

      <Switch
        aria-disabled={saving}
        checked={item.visible !== false}
        onCheckedChange={() => onToggleVisibility(item.id)}
        aria-label={labels.show(item.name)}
        className={classNames?.switchRoot}
      />
    </SortableListItem>
  );
});

export function NavigationCustomizationPopover({
  items,
  onReorder,
  onToggleVisibility,
  onTogglePinned,
  onReset,
  isVisible = true,
  onOpenChange,
  labels,
  onActionError,
  classNames: classNamesProp,
  slots,
  railRef,
}: NavigationCustomizationPopoverProps) {
  const classNames = useMemo(() => resolveNavigationRailClassNames(classNamesProp), [classNamesProp]);
  const { triggerRef, anchor, open, changeOpen } = useRailPopover(railRef, onOpenChange);
  // The host owns the list, including optimistic updates and rollbacks. A second
  // write cannot safely use the same order while the first is still in flight.
  const [saving, setSaving] = useState(false);
  const inFlight = useRef(false);
  const save = useCallback(async (
    action: NavigationRailActionError['action'],
    write: () => Promise<void>,
    itemId?: string,
  ) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setSaving(true);
    try {
      await write();
    } catch (error) {
      onActionError?.({ action, itemId, error });
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }, [onActionError]);

  const handleTogglePinned = useCallback(
    (id: string) => void save('toggle-pinned', () => onTogglePinned(id), id),
    [onTogglePinned, save],
  );
  const handleToggleVisibility = useCallback(
    (id: string) => void save('toggle-visibility', () => onToggleVisibility(id), id),
    [onToggleVisibility, save],
  );

  const byId = useMemo(() => new Map(items.map(item => [item.id, item])), [items]);
  const handleOrderChange = useCallback((next: string[]) => {
    // Items can be added or removed by the host during a drag.
    const reordered = next.flatMap(id => byId.get(id) ?? []);
    if (next.length !== items.length || reordered.length !== items.length || new Set(next).size !== byId.size) return;
    void save('reorder', () => onReorder(reordered));
  }, [byId, items.length, onReorder, save]);

  const CustomizeIcon = slots?.customizeIcon ?? Edit;
  const ResetIcon = slots?.resetIcon ?? RotateCcw;

  const l = useMemo(() => resolveCustomizationLabels(labels), [labels]);
  const title = l.title;
  const description = l.description;
  const resetLabel = l.reset;
  const order = useMemo(() => items.map(item => item.id), [items]);
  const nameOf = useCallback((id: string) => byId.get(id)?.name, [byId]);
  // The labels name the item whose place the moving one takes.
  const message = useCallback(
    ({ type, label, position }: SortableListMessage) => {
      const overName = items[position - 1]?.name ?? label;
      switch (type) {
        case 'grab':
          return l.dragStart(label);
        case 'move':
          return l.dragOver(label, overName);
        case 'drop':
          return l.dragEnd(label, overName);
        case 'cancel':
          return l.dragCancel(label);
        default: {
          const unhandled: never = type;
          return unhandled;
        }
      }
    },
    [l, items]
  );

  return (
    <Popover open={open} onOpenChange={changeOpen} modal={false}>
      <PopoverTrigger
        render={
          <Button
            ref={triggerRef}
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={title}
            className={cn(
              classNames?.customizeButton,
              !isVisible && !open && classNames?.customizeButtonHidden
            )}
            data-visible={isVisible || open}
          >
            <CustomizeIcon className={classNames?.customizeIcon} />
          </Button>
        }
      />
      <PopoverContent
        side="end"
        align="start"
        anchor={anchor}
        aria-busy={saving}
        className={classNames?.customizePopover}
      >
        <div className={classNames?.customizeHeader}>
          <div className="min-w-0 [overflow-wrap:anywhere]">
            <h3 className={classNames?.customizeTitle}>{title}</h3>
            <p className={classNames?.customizeDescription}>{description}</p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => void save('reset', onReset)}
            aria-disabled={saving}
            className={classNames?.customizeReset}
          >
            <ResetIcon className={classNames?.customizeResetIcon} />
            {resetLabel}
          </Button>
        </div>

        <ScrollArea className={classNames?.customizeList} viewportClassName="h-auto min-h-0" fade="b">
          <SortableList
            value={order}
            disabled={saving}
            onValueChange={handleOrderChange}
            itemLabel={nameOf}
            message={message}
            instructions={l.dragInstructions}
            aria-label={title}
            className="space-y-1"
          >
            {({ order: currentOrder }) =>
              currentOrder.map((id) => {
                const item = byId.get(id);
                return item ? (
                  <SortableItem
                    key={item.id}
                    item={item}
                    saving={saving}
                    onToggleVisibility={handleToggleVisibility}
                    onTogglePinned={handleTogglePinned}
                    labels={l}
                    classNames={classNames}
                    slots={slots}
                  />
                ) : null;
              })
            }
          </SortableList>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
