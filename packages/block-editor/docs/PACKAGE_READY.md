# Block editor composition

Use the full-page preset for a standard editor. Compose the same parts inside a session for a custom layout.

| Role | Public name |
|------|-------------|
| Package | `@publikit/block-editor` |
| Full-page preset | `BlockEditor` |
| Host root | `BlockEditorRoot` (AI provider mounted inside) |
| Entity session | `BlockEditorSession` (`fallback` while loading) |
| Draft / TipTap / AI context (no UI) | `BlockEditorComposer` + `useBlockEditorComposer()` |
| Parts | `BlockEditorHeader`, `BlockEditorTitle`, `BlockEditorContent`, `BlockEditorFooter`, `BlockEditorSidebar`, `BlockEditorOutline`, `BlockEditorRecoveryBanner` |
| Layout helper | `BlockEditorSidebarLayout` |
| Headless hooks | `useBlockEditorSession()`, `useBlockEditorComposer()` |

## Composition model

```tsx
<BlockEditorRoot adapter={adapter} services={services} components={slots}>
  <BlockEditorSession entityId={id} fallback={<Spinner />}>
    <BlockEditorComposer>
      <BlockEditorRecoveryBanner />
      <BlockEditorHeader
        start={startActions}
        end={endActions}
      />
      <BlockEditorSidebarLayout sidebar={<BlockEditorSidebar />}>
        <BlockEditorTitle />
        <BlockEditorContent />
        <BlockEditorFooter />
      </BlockEditorSidebarLayout>
    </BlockEditorComposer>
  </BlockEditorSession>
</BlockEditorRoot>
```

| Decision | Recommendation |
|----------|----------------|
| Chrome API | Compound components + context; no visibility flags |
| Part naming | `BlockEditor*` named exports (not `Editor.Header`) |
| Pane-level dialogs | Mounted by `BlockEditorComposer`; opened via context |
| Read-only notice | Inside `BlockEditorContent` |
| Recovery banner | `BlockEditorRecoveryBanner` part |
| Preset-only actions | Header `start`/`end` slots + small sub-parts |
| Split / collections / auto-create | `BlockEditor` preset only |
| Headless escape hatch | `useBlockEditorSession()` + `useBlockEditorComposer()` |
| Folders | `surface/composer/`, `surface/parts/`, `surface/layouts/`, `surface/presets/` |

## Host responsibilities

Register optional extensions for both authoring and previews. Pass the same
registry to `BlockEditorPreview` and `renderBlockEditorHtml` to keep stored
blocks readable. A disabled pack can preserve existing content while hiding
its creation commands.

Supply an entity adapter and inject realtime, collaboration, AI and i18n
services through the root. Use a version token that changes on body or title
writes. The session sends it as `expectedVersion` and queues field changes
after pending autosaves. On a save conflict, the session discards pending
local edits and recovery data, reloads the server copy and shows a conflict
notice. In collaboration mode the sync peer writes the body. Other peers
merge server-owned fields while retaining the shared Yjs document.

## Persistence and recovery

Before an explicit save, publish or close, the session collects pending
TipTap input. It waits for the latest queued body write before publishing
or releasing the document. If the write fails the session stays open. Retry
with Save. With automatic saving off, background timers and unmount do not
send the draft. Explicit close and queued field writes still flush it.

Recovery keys include entity type, workspace, user and document ID. Provide
stable host IDs. Older unscoped local copies cannot be attributed to a user
and are left untouched. A successful save only clears the matching draft.
A newer local edit keeps its recovery copy with the acknowledged version.

The editor refuses to write a schema newer than v3. Table width repair
runs in memory on supported documents. Numeric legacy widths become
numbers, invalid positions in a merged cell become zero, and unusable
widths fall back to automatic sizing. Stored data changes on the next
successful edit. No bulk migration is required.
