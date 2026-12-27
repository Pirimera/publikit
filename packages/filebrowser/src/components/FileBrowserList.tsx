import { useMemo, type KeyboardEvent } from 'react';
import { ChevronRight, Folder } from 'lucide-react';
import {
  Listbox,
  ListboxItem,
  ListboxItemIcon,
  ListboxItemIndicator,
  Skeleton,
  type ListboxValueChangeReason,
} from '@publikit/ui';
import { cn } from '@publikit/utils';
import { useFileBrowserContext } from '../lib/context';
import { fileIcon, fileMeta, isFolder, isSelectable } from '../lib/items';
import type { FileBrowserItem } from '../types';

export type FileBrowserListProps = {
  /** Sizing and chrome; the list scrolls past `max-h`. */
  className?: string;
};

const BOX_CLASS = 'min-h-60 max-h-90 rounded-md border border-border';

/**
 * The open folder's items as a listbox: one tab stop, arrows and typing move between items.
 * A press or Enter opens a folder; a file is selected by press, Space or Enter, and the selected
 * file is confirmed by Enter or a double click.
 */
export function FileBrowserList({ className }: FileBrowserListProps) {
  const { mode, items, selectedId, loading, busy, labels, locale, onNavigate, onSelect, onConfirm } =
    useFileBrowserContext('FileBrowserList');
  const dates = useMemo(() => new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }), [locale]);

  if (loading) {
    return (
      <div data-file-browser-status="" tabIndex={-1} role="status" className={cn(BOX_CLASS, 'space-y-2 p-3', className)}>
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-3/4" />
        <span className="sr-only">{labels.loading}</span>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div data-file-browser-status="" tabIndex={-1} role="status" className={cn(BOX_CLASS, 'flex flex-col items-center justify-center gap-1 px-4 py-16 text-center', className)}>
        <p className="text-sm font-medium">{labels.emptyTitle}</p>
        <p className="max-w-sm text-xs text-muted-foreground">{labels.emptyDescription}</p>
      </div>
    );
  }

  const open = (item: FileBrowserItem) => {
    onNavigate(item.id);
    if (mode === 'pick-folder') onSelect(item);
  };

  const handleValueChange = (id: string | null, details: { reason: ListboxValueChangeReason }) => {
    const item = id === null ? undefined : items.find((row) => row.id === id);
    if (!item || busy) return;
    // A folder opens on press / Enter (below); typing onto one only selects it, in `pick-folder`.
    if (isFolder(item) && details.reason === 'item-press') return;
    if (isSelectable(item, mode)) onSelect(item);
  };

  return (
    <Listbox
      aria-label={labels.list}
      aria-busy={busy || undefined}
      activation="manual"
      readOnly={busy}
      value={selectedId !== null && items.some((item) => item.id === selectedId && isSelectable(item, mode)) ? selectedId : null}
      onValueChange={handleValueChange}
      className={cn(BOX_CLASS, 'scroll-fade', className)}
    >
      {items.map((item) => {
        const folder = isFolder(item);
        const Icon = folder ? Folder : fileIcon(item.mimeType);
        const meta = folder ? null : fileMeta(item, locale, dates);
        const confirmable = !folder && mode === 'pick-file';
        return (
          <ListboxItem
            key={item.id}
            value={item.id}
            label={item.name}
            className="min-h-10 gap-2.5 motion-reduce:transition-none"
            onClick={folder && !busy ? () => open(item) : undefined}
            onDoubleClick={confirmable && !busy ? () => onConfirm(item) : undefined}
            onKeyDown={(event: KeyboardEvent<HTMLElement>) => {
              if (event.key !== 'Enter' || busy || event.repeat || event.nativeEvent.isComposing) return;
              if (folder) open(item);
              else if (confirmable && selectedId === item.id) onConfirm(item);
            }}
          >
            <ListboxItemIcon>
              <Icon className={folder ? 'text-primary' : undefined} />
            </ListboxItemIcon>
            {/* Names and sizes keep their own direction, so an LTR name reads and truncates right in RTL. */}
            <span className="min-w-0 flex-1 text-start">
              <span dir="auto" className="block truncate font-medium">
                {item.name}
              </span>
              {meta ? (
                <span dir="auto" className="block truncate text-xs text-muted-foreground">
                  {meta}
                </span>
              ) : null}
            </span>
            {item.badge ? <span dir="auto" className="max-w-1/3 truncate text-xs text-muted-foreground">{item.badge}</span> : null}
            {folder ? (
              <ListboxItemIcon mirror>
                <ChevronRight />
              </ListboxItemIcon>
            ) : (
              <ListboxItemIndicator />
            )}
          </ListboxItem>
        );
      })}
    </Listbox>
  );
}
