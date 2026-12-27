import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';

type Rect = { x: number; y: number; width: number; height: number };

/**
 * Positions a rail popover against the rail's outer edge instead of its trigger:
 * the rail's inline extent with the trigger's block extent. Opening `side="end"`
 * from it clears the whole rail in either direction, so the popover never covers it.
 * Without a rail (a popover used on its own) it returns `undefined`: the trigger anchors.
 */
function useRailEdgeAnchor(
  railRef: RefObject<HTMLElement | null> | undefined,
  triggerRef: RefObject<HTMLElement | null>,
) {
  return useMemo(() => {
    if (!railRef) return undefined;
    return {
      getBoundingClientRect: (): Rect => {
        const trigger = triggerRef.current?.getBoundingClientRect();
        const rail = railRef.current?.getBoundingClientRect();
        if (!trigger) return { x: 0, y: 0, width: 0, height: 0 };
        if (!rail) return trigger;
        return { x: rail.x, y: trigger.y, width: rail.width, height: trigger.height };
      },
    };
  }, [railRef, triggerRef]);
}

/** A portalled menu must close when its trigger leaves the responsive layout. */
export function useRailPopover(
  railRef?: RefObject<HTMLElement | null>,
  onOpenChange?: (open: boolean) => void,
) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const anchor = useRailEdgeAnchor(railRef, triggerRef);
  const [open, setOpen] = useState(false);
  const changeOpen = useCallback((next: boolean) => {
    setOpen(next);
    onOpenChange?.(next);
  }, [onOpenChange]);

  useEffect(() => {
    const trigger = triggerRef.current;
    if (!open || !trigger) return;
    const observer = new ResizeObserver(() => {
      if (!trigger.getClientRects().length) changeOpen(false);
    });
    observer.observe(trigger);
    return () => observer.disconnect();
  }, [changeOpen, open]);

  return { triggerRef, anchor, open, changeOpen };
}
