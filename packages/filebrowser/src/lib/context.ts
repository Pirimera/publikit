import { createContext, useContext } from 'react';
import type { FileBrowserCrumb, FileBrowserItem, FileBrowserLabels, FileBrowserMode } from '../types';

export type FileBrowserContextValue = {
  mode: FileBrowserMode;
  /** Items the mode lists: folders only in `pick-folder`. */
  items: FileBrowserItem[];
  breadcrumbs: FileBrowserCrumb[];
  selectedId: string | null;
  /** Whether the selection is something `FileBrowserConfirm` may confirm. */
  canConfirm: boolean;
  loading: boolean;
  busy: boolean;
  labels: FileBrowserLabels;
  locale: string;
  onNavigate: (folderId: string) => void;
  onSelect: (item: FileBrowserItem) => void;
  onConfirm: (item?: FileBrowserItem) => void;
};

export const FileBrowserContext = createContext<FileBrowserContextValue | null>(null);

export function useFileBrowserContext(part: string): FileBrowserContextValue {
  const value = useContext(FileBrowserContext);
  if (!value) {
    throw new Error(`<${part}> must be used inside <FileBrowser>.`);
  }
  return value;
}
