import { File, FileAudio, FileImage, FileText, FileVideo, type LucideIcon } from 'lucide-react';
import { formatBytes } from '@publikit/utils';
import type { FileBrowserItem, FileBrowserMode } from '../types';

export function isFolder(item: FileBrowserItem): boolean {
  return item.kind === 'folder' || item.kind === 'root';
}

/** Whether pressing the item selects it (rather than only opening it). */
export function isSelectable(item: FileBrowserItem, mode: FileBrowserMode): boolean {
  return mode === 'pick-folder' ? isFolder(item) : !isFolder(item);
}

const MIME_PREFIX_ICONS: [prefix: string, icon: LucideIcon][] = [
  ['image/', FileImage],
  ['video/', FileVideo],
  ['audio/', FileAudio],
  ['text/', FileText],
  ['application/pdf', FileText],
];

export function fileIcon(mimeType: string | null | undefined): LucideIcon {
  const mime = mimeType ?? '';
  return MIME_PREFIX_ICONS.find(([prefix]) => mime.startsWith(prefix))?.[1] ?? File;
}

/** Size and last change of a file, e.g. "1.2 MB · 3 Dec 2026". */
export function fileMeta(item: FileBrowserItem, locale: string, dates: Intl.DateTimeFormat): string | null {
  const parts: string[] = [];
  if (typeof item.sizeBytes === 'number') parts.push(formatBytes(item.sizeBytes, locale));
  if (item.updatedAt) {
    const date = new Date(item.updatedAt);
    if (!Number.isNaN(date.getTime())) parts.push(dates.format(date));
  }
  return parts.length > 0 ? parts.join(' · ') : null;
}
