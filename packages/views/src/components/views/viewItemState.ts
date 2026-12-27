import { useLayoutEffect, useState, type MouseEventHandler } from 'react';
import { findViewItemControl } from './viewItemControl';
import type { ItemControlProps } from '@publikit/ui';
import type { ViewItemState } from './viewProps';
import type { ViewSelectionController } from './view-selection-primitive';

export function viewItemState(
  id: string,
  options: {
    open: boolean;
    checked: boolean;
    onOpen?: () => void;
    selection: ViewSelectionController | null;
    onStep?: (delta: 1 | -1, source: HTMLElement) => void;
    arrows?: boolean;
    extra?: ItemControlProps;
  },
): ViewItemState {
  const { open, checked, onOpen, selection, onStep, arrows = true, extra } = options;
  const onClick: MouseEventHandler<HTMLElement> | undefined = selection || extra?.onClick
    ? (event) => {
        extra?.onClick?.(event);
        if (event.defaultPrevented) return;
        if (!selection) {
          onOpen?.();
          return;
        }
        if (!onOpen && !event.shiftKey) {
          selection.toggle(id);
          return;
        }
        const result = selection.press(id, event);
        if (result === 'open') onOpen?.();
      }
    : undefined;

  const onKeyDown: ItemControlProps['onKeyDown'] = (event) => {
    extra?.onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (event.metaKey || event.ctrlKey) {
      if (event.key.toLowerCase() === 'a' && selection) {
        event.preventDefault();
        selection.toggleAll();
      }
      return;
    }
    if (event.altKey) return;
    const down = event.key === 'j' || (arrows && event.key === 'ArrowDown');
    const up = event.key === 'k' || (arrows && event.key === 'ArrowUp');
    if (!onStep || (!down && !up)) return;
    event.preventDefault();
    onStep(down ? 1 : -1, event.currentTarget);
  };

  const controlProps: ItemControlProps = {
    ...extra,
    'data-view-control': '',
    ...(selection && !onOpen ? { 'aria-pressed': checked } : {}),
    ...(onClick ? { onClick } : {}),
    onKeyDown,
    'aria-keyshortcuts': [extra?.['aria-keyshortcuts'], 'j k'].filter(Boolean).join(' '),
  };

  return {
    selected: open,
    checked,
    onSelect: onOpen ?? (selection ? () => selection.toggle(id) : undefined),
    controlProps,
  };
}

/** Moves focus to the next mounted item. The caller keeps that row rendered. */
export function useFocusedItem(ids: readonly string[]) {
  const [target, setTarget] = useState<{ id: string; root: Element } | null>(null);
  useLayoutEffect(() => {
    if (target) findViewItemControl(target.id, target.root)?.focus();
  }, [target]);
  const step = (id: string, delta: 1 | -1, source: HTMLElement) => {
    const root = source.closest('[data-slot="scroll-area-viewport"]');
    const index = ids.indexOf(id);
    const next = ids[index + delta];
    if (root && index >= 0 && next !== undefined) setTarget({ id: next, root });
  };
  return { focusedId: target?.id ?? null, step };
}
