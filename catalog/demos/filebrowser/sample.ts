import type { FileBrowserCrumb, FileBrowserItem, FileBrowserLabels } from '@publikit/filebrowser';

export const LABELS: Partial<FileBrowserLabels> = {
  emptyDescription: 'Files and folders added here will show up in this list.',
  loading: 'Loading files',
  busy: 'Importing…',
  confirm: 'Choose',
};

export const ROOT_ID = 'root';

const ITEMS: readonly FileBrowserItem[] = [
  { id: 'brand', parentId: ROOT_ID, kind: 'folder', name: 'Brand assets' },
  { id: 'reports', parentId: ROOT_ID, kind: 'folder', name: 'Reports' },
  { id: 'archive', parentId: ROOT_ID, kind: 'folder', name: 'Archive' },
  {
    id: 'handbook',
    parentId: ROOT_ID,
    kind: 'file',
    name: 'Team handbook.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 1_840_000,
    updatedAt: '2026-11-03T09:00:00Z',
  },
  { id: 'budget', parentId: ROOT_ID, kind: 'file', name: 'Budget 2026.xlsx', badge: 'Linked', sizeBytes: 92_000 },
  { id: 'intro', parentId: ROOT_ID, kind: 'file', name: 'Intro.mp4', mimeType: 'video/mp4', sizeBytes: 48_000_000 },
  { id: 'jingle', parentId: ROOT_ID, kind: 'file', name: 'Jingle.mp3', mimeType: 'audio/mpeg', sizeBytes: 3_100_000 },
  { id: 'logos', parentId: 'brand', kind: 'folder', name: 'Logos' },
  { id: 'guidelines', parentId: 'brand', kind: 'file', name: 'Brand guidelines.pdf', mimeType: 'application/pdf', sizeBytes: 5_200_000 },
  { id: 'palette', parentId: 'brand', kind: 'file', name: 'Colour palette.png', mimeType: 'image/png', badge: 'Imported', sizeBytes: 310_000 },
  { id: 'logo-dark', parentId: 'logos', kind: 'file', name: 'logo-dark.svg', mimeType: 'image/svg+xml', sizeBytes: 4_200 },
  { id: 'logo-light', parentId: 'logos', kind: 'file', name: 'logo-light.svg', mimeType: 'image/svg+xml', sizeBytes: 4_100 },
  { id: 'y2026', parentId: 'reports', kind: 'folder', name: '2026' },
  { id: 'q1', parentId: 'reports', kind: 'file', name: 'Q1 audience report.pdf', mimeType: 'application/pdf', sizeBytes: 2_400_000 },
  {
    id: 'long',
    parentId: 'reports',
    kind: 'file',
    name: 'Annual review of regional readership, subscriptions and advertising revenue — final version approved by the board.docx',
    badge: 'Linked',
    sizeBytes: 640_000,
  },
  { id: 'regional', parentId: 'y2026', kind: 'folder', name: 'Regional readership and subscriptions' },
  { id: 'approved', parentId: 'regional', kind: 'folder', name: 'Approved by the board' },
  { id: 'final', parentId: 'approved', kind: 'file', name: 'Final.pdf', mimeType: 'application/pdf', sizeBytes: 820_000 },
];

const byId = new Map(ITEMS.map((item) => [item.id, item]));

export function childrenOf(parentId: string): FileBrowserItem[] {
  return ITEMS.filter((item) => item.parentId === parentId);
}

/** The path from the root to a folder, as a host's breadcrumb API would return it. */
export function trailOf(folderId: string): FileBrowserCrumb[] {
  const trail: FileBrowserCrumb[] = [];
  let current = byId.get(folderId);
  while (current) {
    trail.unshift({ id: current.id, name: current.name });
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return [{ id: ROOT_ID, name: 'My files' }, ...trail];
}

export function folderItem(folderId: string): FileBrowserItem {
  return byId.get(folderId) ?? { id: ROOT_ID, parentId: null, kind: 'root', name: 'My files' };
}
