import { useEffect, useState } from 'react';
import { Button } from '@publikit/ui';
import {
  FileBrowser,
  FileBrowserBreadcrumb,
  FileBrowserConfirm,
  FileBrowserList,
  type FileBrowserItem,
  type FileBrowserMode,
} from '@publikit/filebrowser';
import { defineDemo } from '../../kit';
import { LABELS, ROOT_ID, childrenOf, folderItem, trailOf } from './sample';

const noop = () => undefined;

/** The host side: "loads" a folder after a short delay and keeps the selection. */
function Browser({ mode, initialFolder = ROOT_ID }: { mode: FileBrowserMode; initialFolder?: string }) {
  const [folderId, setFolderId] = useState(initialFolder);
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const [selected, setSelected] = useState<FileBrowserItem | null>(mode === 'pick-folder' ? folderItem(initialFolder) : null);
  const [pending, setPending] = useState<FileBrowserItem | null>(null);
  const [result, setResult] = useState('Nothing chosen yet.');

  useEffect(() => {
    const timer = setTimeout(() => setLoadedId(folderId), 350);
    return () => clearTimeout(timer);
  }, [folderId]);

  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => {
      setPending(null);
      setResult(`Chosen: ${pending.name}`);
    }, 800);
    return () => clearTimeout(timer);
  }, [pending]);

  return (
    <div className="max-w-xl space-y-3">
      <FileBrowser
        mode={mode}
        items={loadedId === folderId ? childrenOf(folderId) : []}
        breadcrumbs={trailOf(folderId)}
        selectedId={selected?.id ?? null}
        loading={loadedId !== folderId}
        busy={pending !== null}
        labels={LABELS}
        onNavigate={(id) => {
          setFolderId(id);
          setSelected(mode === 'pick-folder' ? folderItem(id) : null);
        }}
        onSelect={setSelected}
        onConfirm={(item) => setPending(item ?? selected)}
      >
        <FileBrowserBreadcrumb />
        <FileBrowserList />
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setPending(null);
              setSelected(null);
              setResult('Cancelled.');
            }}
          >
            Cancel
          </Button>
          <FileBrowserConfirm />
        </div>
      </FileBrowser>
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {result}
      </p>
    </div>
  );
}

function StaticBrowser({
  folderId = ROOT_ID,
  selectedId = null,
  loading = false,
  busy = false,
  confirmDisabled = false,
}: {
  folderId?: string;
  selectedId?: string | null;
  loading?: boolean;
  busy?: boolean;
  confirmDisabled?: boolean;
}) {
  return (
    <div className="max-w-xl">
      <FileBrowser
        mode="pick-file"
        items={loading ? [] : childrenOf(folderId)}
        breadcrumbs={trailOf(folderId)}
        selectedId={selectedId}
        loading={loading}
        confirmDisabled={confirmDisabled}
        busy={busy}
        labels={LABELS}
        onNavigate={noop}
        onSelect={noop}
        onConfirm={noop}
      >
        <FileBrowserBreadcrumb />
        <FileBrowserList />
        <div className="flex justify-end">
          <FileBrowserConfirm>Attach</FileBrowserConfirm>
        </div>
      </FileBrowser>
    </div>
  );
}

function PickFile() {
  return <Browser mode="pick-file" />;
}

function PickFolder() {
  return <Browser mode="pick-folder" />;
}

function LongPath() {
  return <Browser mode="pick-file" initialFolder="approved" />;
}

function Loading() {
  return <StaticBrowser loading />;
}

function Empty() {
  return <StaticBrowser folderId="archive" />;
}

function SelectionAndLongNames() {
  return <StaticBrowser folderId="reports" selectedId="long" />;
}

function Busy() {
  return <StaticBrowser folderId="reports" selectedId="q1" busy />;
}

function ConfirmDisabled() {
  return <StaticBrowser selectedId="handbook" confirmDisabled />;
}

export default defineDemo({
  entry: '@publikit/filebrowser',
  title: 'File Browser',
  description:
    'A folder browser for file and folder pickers, built from parts: a root that holds the open folder and the selection, the breadcrumb, the item list and the confirm button — lay them out freely, e.g. the confirm button in a dialog footer. It is presentational: the host loads folders and owns the selection.',
  covers: ['FileBrowser', 'FileBrowserBreadcrumb', 'FileBrowserList', 'FileBrowserConfirm'],
  stories: [
    {
      name: 'Pick a file',
      description:
        'One tab stop; arrows and typing move between items. A press or Enter opens a folder; a file is selected by press, Space or Enter, and the selected file is confirmed by Enter or a double click. Confirming shows the busy state.',
      render: PickFile,
    },
    {
      name: 'Pick a folder',
      description: 'Only folders are listed. The open folder is the target until you open another one.',
      render: PickFolder,
    },
    {
      name: 'Long path',
      description: 'A path longer than `maxItems` (4) keeps the root and the last three folders; the ellipsis shows the rest.',
      render: LongPath,
    },
    { name: 'Loading', render: Loading },
    { name: 'Empty folder', render: Empty },
    {
      name: 'Selection, badges and long names',
      render: SelectionAndLongNames,
    },
    {
      name: 'Busy',
      description: 'While the host works on the confirmed item the list stays visible but read-only.',
      render: Busy,
    },
    {
      name: 'Confirm disabled by the host',
      description: '`confirmDisabled` on `FileBrowser` blocks the button, Enter and double click while leaving navigation available.',
      render: ConfirmDisabled,
    },
  ],
});
