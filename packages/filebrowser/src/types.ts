import type { ReactNode } from 'react';

export type FileBrowserItemKind = 'folder' | 'file' | 'root';

export type FileBrowserItem = {
  id: string;
  parentId: string | null;
  kind: FileBrowserItemKind;
  name: string;
  mimeType?: string | null;
  sizeBytes?: number | null;
  updatedAt?: string | null;
  /** Optional host badge (e.g. linked / imported). */
  badge?: string | null;
};

export type FileBrowserCrumb = {
  id: string;
  name: string;
};

/** `pick-file` lists folders and files and selects a file; `pick-folder` lists folders only. */
export type FileBrowserMode = 'pick-file' | 'pick-folder';

export type FileBrowserLabels = {
  /** Accessible name of the folder path `<nav>`. */
  breadcrumb: string;
  /** The ellipsis button that shows the folders hidden from a long path. */
  showFullPath: string;
  /** Accessible name of the item list. */
  list: string;
  emptyTitle: string;
  emptyDescription: string;
  loading: string;
  /** Confirm button text while the host works on the confirmed item (e.g. importing it). */
  busy: string;
  confirm: string;
};

export const DEFAULT_FILE_BROWSER_LABELS: FileBrowserLabels = {
  breadcrumb: 'Folder path',
  showFullPath: 'Show full path',
  list: 'Folder contents',
  emptyTitle: 'This folder is empty',
  emptyDescription: 'Open another folder or cancel.',
  loading: 'Loading…',
  busy: 'Working…',
  confirm: 'Select',
};

export type FileBrowserProps = {
  mode: FileBrowserMode;
  /** The open folder's children. */
  items: FileBrowserItem[];
  /** Path from the root to the open folder; the last crumb is the open folder. */
  breadcrumbs: FileBrowserCrumb[];
  selectedId: string | null;
  /** The open folder is loading: the list shows placeholders. */
  loading?: boolean;
  /** The host is working on the confirmed item: the list stays visible but read-only. */
  busy?: boolean;
  /** Prevent every confirmation route, including Enter and double click. Navigation stays available. */
  confirmDisabled?: boolean;
  labels?: Partial<FileBrowserLabels>;
  /** BCP 47 locale for file sizes and dates. Default `en`. */
  locale?: string;
  onNavigate: (folderId: string) => void;
  onSelect: (item: FileBrowserItem) => void;
  /**
   * `FileBrowserConfirm` calls it with no argument (the host's current selection); a double
   * click or Enter on the selected file passes that file, so the host never reads a selection
   * it has not stored yet.
   */
  onConfirm: (item?: FileBrowserItem) => void;
  className?: string;
  children: ReactNode;
};
