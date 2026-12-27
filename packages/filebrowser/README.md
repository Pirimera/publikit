# `@publikit/filebrowser`

Presentational folder browser for file and folder pickers, built from parts. The host loads folders and owns navigation and selection; the parts take plain data.

Built on `@publikit/ui` (`Listbox`, `Breadcrumb`, `Button`, `Skeleton`).

## External packages

| Package | Installed by | License | Used for |
|---|---|---|---|
| `lucide-react` | The app | ISC | Folder and file icons |
| `react` | The app | MIT | Runtime of the components |
| `react-dom` | The app | MIT | Peer of `@publikit/ui`, which this package draws with |

## Usage

```tsx
import {
  FileBrowser,
  FileBrowserBreadcrumb,
  FileBrowserConfirm,
  FileBrowserList,
} from '@publikit/filebrowser';

<FileBrowser
  mode="pick-file" // or 'pick-folder'
  items={items}
  breadcrumbs={breadcrumbs}
  selectedId={selected?.id ?? null}
  loading={isLoading}
  busy={isImporting}
  confirmDisabled={!canUseDestination}
  locale="tr"
  labels={{ confirm: t('select'), busy: t('importing') }}
  onNavigate={setFolderId}
  onSelect={setSelected}
  onConfirm={(item) => pick(item ?? selected)}
>
  <FileBrowserBreadcrumb />
  <FileBrowserList />
  <DialogFooter>
    <Button variant="outline" onClick={close}>{t('cancel')}</Button>
    <FileBrowserConfirm />
  </DialogFooter>
</FileBrowser>
```

The parts read the root through context, so lay them out freely — the confirm button usually sits in a dialog footer next to the host's own Cancel.

## Behavior

- **List**: one listbox with one tab stop; arrow keys, Home / End and typing move between items without opening or selecting anything.
- **`pick-file`**: a press or Enter opens a folder; a press, Space or Enter selects a file; Enter or a double click on the selected file calls `onConfirm(file)`.
- **`pick-folder`**: only folders are listed; a press or Enter opens a folder and selects it. The host usually keeps the open folder selected.
- **Confirm** calls `onConfirm()` from the button. A file must be listed. A folder must be listed or be the last breadcrumb. A direct double click passes the listed file even before the controlled selection catches up.
- Set `confirmDisabled` on `FileBrowser` to block the button, Enter and double click together. Navigation stays available. The host supplies authorized items, clears stale selections on navigation and verifies access again when applying the operation. Use the root prop in place of `disabled` on `FileBrowserConfirm`.
- **`loading`** shows a status message. On folder navigation, focus follows the status to the new list or empty state unless the user moves it elsewhere. **`busy`**: the host works on the confirmed item (e.g. importing it) — the list stays visible but read-only (`aria-busy`), and the confirm button shows `labels.busy`.
- **Breadcrumb**: every crumb but the last opens its folder; the last carries `aria-current="location"`. A path longer than `maxItems` (default 4) keeps the root and the last `maxItems - 1` folders behind an ellipsis button that reveals the rest and moves focus to the first revealed folder.
- **`locale`** (BCP 47, default `en`) formats file sizes and dates.

## Exports

| Export | Role |
|--------|------|
| `FileBrowser` | Root: open folder, selection, `loading` / `busy`, labels and callbacks |
| `FileBrowserBreadcrumb` | Path `<nav>` with collapsing (`maxItems`) |
| `FileBrowserList` | Item listbox, loading placeholders and empty state; size it with `className` |
| `FileBrowserConfirm` | Confirm `Button` (takes presentation props from `Button`, children replace `labels.confirm`) |
| `FileBrowserItem`, `FileBrowserItemKind`, `FileBrowserCrumb`, `FileBrowserMode`, `FileBrowserProps` | Data shapes (`kind`: `folder` / `file` / `root`; optional `badge`) |
| `FileBrowserLabels`, `DEFAULT_FILE_BROWSER_LABELS` | English copy defaults; pass partial `labels` to translate |
