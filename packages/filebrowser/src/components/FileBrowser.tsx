import { useLayoutEffect, useMemo, useRef } from 'react';
import { cn } from '@publikit/utils';
import { FileBrowserContext, type FileBrowserContextValue } from '../lib/context';
import { isFolder, isSelectable } from '../lib/items';
import { DEFAULT_FILE_BROWSER_LABELS, type FileBrowserProps } from '../types';

/**
 * The root: holds the open folder, the selection and the callbacks. Lay out
 * `FileBrowserBreadcrumb`, `FileBrowserList` and `FileBrowserConfirm` freely inside it, e.g.
 * the confirm button in a dialog footer.
 */
export function FileBrowser({
  mode,
  items,
  breadcrumbs,
  selectedId,
  loading = false,
  busy = false,
  confirmDisabled = false,
  labels: labelsProp,
  locale = 'en',
  onNavigate,
  onSelect,
  onConfirm,
  className,
  children,
}: FileBrowserProps) {
  const root = useRef<HTMLDivElement>(null);
  const destination = useRef<string | null>(null);
  const current = breadcrumbs[breadcrumbs.length - 1]?.id;
  // Follow a navigation initiated in this browser only while the old control has lost focus.
  useLayoutEffect(() => {
    const host = root.current;
    if (!host || destination.current === null) return;
    const doc = host.ownerDocument;
    if (doc.activeElement !== doc.body) {
      destination.current = null;
      return;
    }
    if (!loading && current !== destination.current) return;
    const next = host.querySelector<HTMLElement>(
      '[data-file-browser-status], [role="listbox"] [role="option"][tabindex="0"]',
    ) ?? host.querySelector<HTMLElement>('[role="listbox"] [role="option"]');
    next?.focus();
    if (!loading) destination.current = null;
  }, [current, loading]);

  const value = useMemo<FileBrowserContextValue>(() => {
    const visible = mode === 'pick-folder' ? items.filter(isFolder) : items;
    const selected = selectedId === null ? undefined : items.find((item) => item.id === selectedId);
    const allowed = !loading && !busy && !confirmDisabled;
    const canConfirm = allowed && (selected
      ? isSelectable(selected, mode)
      : mode === 'pick-folder' && selectedId === current && selectedId != null);
    return {
      mode,
      items: visible,
      breadcrumbs,
      selectedId,
      canConfirm,
      loading,
      busy,
      labels: { ...DEFAULT_FILE_BROWSER_LABELS, ...labelsProp },
      locale,
      onNavigate: (id) => {
        if (busy) return;
        destination.current = id;
        onNavigate(id);
      },
      onSelect,
      onConfirm: (file) => {
        // A direct activation carries the listed file even before the controlled value catches up.
        if (file) {
          if (allowed && mode === 'pick-file' && file.kind === 'file') onConfirm(file);
        } else if (canConfirm) onConfirm();
      },
    };
  }, [mode, items, breadcrumbs, current, selectedId, loading, busy, confirmDisabled, labelsProp, locale, onNavigate, onSelect, onConfirm]);

  return (
    <FileBrowserContext.Provider value={value}>
      <div ref={root} className={cn('flex min-h-0 flex-col gap-3', className)} data-slot="file-browser">
        {children}
      </div>
    </FileBrowserContext.Provider>
  );
}
