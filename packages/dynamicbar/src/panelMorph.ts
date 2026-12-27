import { useCallback, type RefObject } from 'react';

/** How the panel lines up with the capsule (matches PopoverContent `align`). */
export type DynamicBarPanelAlign = 'center' | 'end';

/**
 * Write the capsule's rect, relative to the popup, as the
 * `--dynamicbar-from-*` insets the panel shell grows from.
 * Insets are percentages of the popup minus the capsule size, so they hold
 * before the popup has laid out (its size is still 0 when the ref attaches).
 * Layout sizes (`offset*`) are used so in-flight transforms do not skew them.
 */
export function applyDynamicBarPanelMorph(
  popup: HTMLElement,
  capsule: HTMLElement,
  align: DynamicBarPanelAlign,
): void {
  const width = capsule.offsetWidth;
  const height = capsule.offsetHeight;
  // Once the popover is placed, collision handling can shift it sideways
  // or flip it above the capsule. Alignment alone no longer gives its origin.
  const target = popup.getBoundingClientRect();
  const origin = capsule.getBoundingClientRect();
  if (target.width && target.height && origin.width && origin.height) {
    const x = origin.left - target.left;
    const y = origin.top - target.top;
    popup.style.setProperty('--dynamicbar-from-top', `${y}px`);
    popup.style.setProperty('--dynamicbar-from-left', `${x}px`);
    popup.style.setProperty('--dynamicbar-from-right', `calc(100% - ${x + origin.width}px)`);
    popup.style.setProperty('--dynamicbar-from-bottom', `calc(100% - ${y + origin.height}px)`);
    popup.style.setProperty('--dynamicbar-from-radius', `${origin.height / 2}px`);
    return;
  }
  const rtl = getComputedStyle(popup).direction === 'rtl';
  const centered = `calc(50% - ${width / 2}px)`;
  const slack = `calc(100% - ${width}px)`;
  const left = align === 'center' ? centered : rtl ? '0px' : slack;
  const right = align === 'center' ? centered : rtl ? slack : '0px';
  const { style } = popup;
  style.setProperty('--dynamicbar-from-top', '0px');
  style.setProperty('--dynamicbar-from-left', left);
  style.setProperty('--dynamicbar-from-right', right);
  style.setProperty('--dynamicbar-from-bottom', `calc(100% - ${height}px)`);
  style.setProperty('--dynamicbar-from-radius', `${height / 2}px`);
}

/**
 * Callback ref for the panel popup: keeps the morph origin in sync with the
 * capsule size so open and close both track the live capsule.
 */
export function useDynamicBarPanelMorph(
  capsuleRef: RefObject<HTMLElement | null>,
  align: DynamicBarPanelAlign,
): (popup: HTMLElement | null) => (() => void) | undefined {
  return useCallback(
    (popup: HTMLElement | null) => {
      const capsule = capsuleRef.current;
      if (!popup || !capsule) return undefined;
      const sync = () => applyDynamicBarPanelMorph(popup, capsule, align);
      sync();
      if (typeof ResizeObserver === 'undefined') return undefined;
      const observer = new ResizeObserver(sync);
      observer.observe(capsule);
      observer.observe(popup);
      const placement = new MutationObserver(sync);
      placement.observe(popup, { attributes: true, attributeFilter: ['data-side', 'data-align', 'data-ending-style'] });
      return () => {
        observer.disconnect();
        placement.disconnect();
      };
    },
    [capsuleRef, align],
  );
}
