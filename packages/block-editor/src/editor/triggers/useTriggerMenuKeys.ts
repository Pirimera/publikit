import { useCallback, useEffect, useRef } from 'react';
import type { Editor } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';

const MENU_KEYS = new Set(['ArrowUp', 'ArrowDown', 'Enter', 'Tab', 'Escape']);

/**
 * While a trigger menu is open its keys belong to the menu. A `handleDOMEvents` handler that
 * returns true makes ProseMirror skip its keymap without `preventDefault`, so the menu still
 * sees the event whichever listener runs first. Returns the menu's `onOpenChange`.
 */
export function useTriggerMenuKeys(editor: Editor): (open: boolean) => void {
  const openRef = useRef(false);

  useEffect(() => {
    if (editor.isDestroyed) return;
    const key = new PluginKey('triggerMenuKeys');
    editor.registerPlugin(
      new Plugin({
        key,
        props: {
          handleDOMEvents: {
            keydown: (_view, event) => openRef.current && MENU_KEYS.has(event.key),
          },
        },
      }),
    );
    return () => {
      openRef.current = false;
      if (!editor.isDestroyed) editor.unregisterPlugin(key);
    };
  }, [editor]);

  return useCallback((open: boolean) => {
    openRef.current = open;
  }, []);
}
