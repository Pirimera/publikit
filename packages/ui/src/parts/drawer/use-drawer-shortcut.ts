import type { RefObject } from 'react';
import { useShortcut, useShortcutHint } from '@ui-sdk/react/shortcuts';

export interface DrawerShortcutOptions {
  contentRef: RefObject<HTMLElement | null>;
  description?: string;
  repeat?: boolean;
  /** Defaults to focus inside this drawer. */
  when?: () => boolean;
}

/** Registers a key on the drawer's layer, so a nested dialog suspends it. */
export function useDrawerShortcut(
  key: string,
  handler: (() => void) | undefined,
  { contentRef, description, repeat, when }: DrawerShortcutOptions,
) {
  useShortcut(handler ? key : null, () => handler?.(), {
    layer: contentRef,
    description,
    repeat,
    allowInInput: false,
    when: when ?? (() => {
      const panel = contentRef.current;
      return !!panel && panel.contains(panel.ownerDocument.activeElement);
    }),
  });
  return useShortcutHint(key).ariaKeyshortcuts;
}
