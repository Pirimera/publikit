# `@publikit/block-editor`

Composable TipTap block editor. Domain packs, adapters, AI transport, collab backend, and activity panel stay in the host product.

Schema metadata **v3**.

## Install

Workspace imports use TypeScript sources. Published packages expose ESM and declarations.
The app installs the peers listed under [External packages](#external-packages).
Every `@tiptap/*` peer is pinned to one exact version, so the app has a single copy
of each. Chrome is built on `@publikit/ui`.

Two things the host must provide:

- **A React Query client.** The session loads, creates and saves documents
  with `useQuery` / `useMutation`, so `BlockEditorRoot` must sit inside the
  app's `QueryClientProvider`. Hosts that read the same document share
  `entityDocumentQueryOptions(adapter, workspaceId, id)`.
- Import `@publikit/ui/styles.css` then `@publikit/block-editor/styles.css` once in your Tailwind v4 stylesheet. The editor and preview both use these styles. Static HTML consumers can load the scoped editor CSS alone.

```tsx
import { BlockEditor, BlockEditorRoot } from '@publikit/block-editor';
import { /* pack helpers */ } from '@publikit/block-editor/pack-kit';

<QueryClientProvider client={queryClient}>
  <BlockEditorRoot
    adapter={adapter}
    flags={flags}
    extensionPacks={packs}
    navigation={navigation}
    auth={auth}
    workspace={workspace}
    components={components}
    resolveMediaAssetUrl={getAssetUrl}
    services={services}
  >
    <BlockEditor />
  </BlockEditorRoot>
</QueryClientProvider>
```

Required: `adapter`, `navigation`, `auth`, `workspace`. Inside them the host
also passes `navigation.resolvePublicPath`, `auth.profileId` and
`workspace.mentionMembers`; `services` carries `realtime`, `collaboration`,
`ai` and `i18n`.

Hosts own their presets and storage shapes:

- `flags` — `Partial<EditorFeatureFlags>` merged over `DEFAULT_EDITOR_FEATURE_FLAGS` (optional chrome, AI, collaboration, split view). Domain packs are not flags: pass them as `extensionPacks` bindings (`enabled: false` preserves a pack's nodes without authoring them); saves record the enabled packs' node types in `metadata.enabledNodeTypes`.
- `navigation.entityId` — the entity the route opens (none: new / `autoCreate`).
- `EntityDocument.title` is a plain string; the adapter maps it to and from its stored shape. `collaborationEntityType` is any string the host's collaboration backend scopes rooms by.
- `PreviewPanel` decides which templates it offers; the editor passes only the title and body.

**i18n:** copy lives in `@publikit/block-editor/i18n/{en,tr,ar}.json`; load it into a host namespace and pass `services.i18n` (`EditorI18nBridge`). Its `useTranslation()` must return a **stable `t`** (same function until the language changes) — editor hooks memoize on it, and a fresh `t` per render rebuilds the TipTap extensions. Without `services.i18n` the package falls back to its English catalog.

## External packages

| Package | Installed by | License | Used for |
|---|---|---|---|
| `@tanstack/react-query` | The app | MIT | Loads, creates and saves the document in the session |
| `@tiptap/core` | The app | MIT | The editor and its extension API |
| `@tiptap/pm` | The app | MIT | ProseMirror, the document model under TipTap |
| `@tiptap/react` | The app | MIT | Editor component, node views and menus |
| `@tiptap/starter-kit` | The app | MIT | Basic nodes and marks, links, underline, drop cursor and undo |
| `@tiptap/extensions` | The app | MIT | Placeholder and character count |
| `@tiptap/extension-list` | The app | MIT | Task lists |
| `@tiptap/extension-code-block-lowlight` | The app | MIT | Highlighted code blocks |
| `@tiptap/extension-collaboration` | The app | MIT | Shared documents over Yjs |
| `@tiptap/extension-collaboration-caret` | The app | MIT | Other people's carets |
| `@tiptap/extension-details` | The app | MIT | Collapsible sections |
| `@tiptap/extension-drag-handle-react` | The app | MIT | The block drag handle |
| `@tiptap/extension-highlight` | The app | MIT | Text highlight |
| `@tiptap/extension-image` | The app | MIT | Images |
| `@tiptap/extension-mention` | The app | MIT | Mentions |
| `@tiptap/extension-node-range` | The app | MIT | Selecting several blocks |
| `@tiptap/extension-table` | The app | MIT | Tables |
| `@tiptap/extension-text-align` | The app | MIT | Text alignment |
| `@tiptap/markdown` | The app | MIT | Reading and writing Markdown |
| `highlight.js` | The app | BSD-3-Clause | Grammars of the code languages |
| `lowlight` | The app | MIT | Runs highlight.js without a DOM |
| `y-protocols` | The app | MIT | Presence of the people editing |
| `yjs` | The app | MIT | The shared document |
| `lucide-react` | The app | ISC | Icons |
| `react` | The app | MIT | Runtime of the components |
| `react-dom` | The app | MIT | Peer of `@publikit/ui`, which this package draws with |

## Authoring features

| Feature | How |
|---------|-----|
| Slash menu | `/` — core blocks plus each pack's `slashCommands` |
| Block menu | Grip beside a block: turn into, callout type, duplicate, move, delete. Mod-Shift-↑/↓ moves the block at the caret |
| Floating toolbar | On a text selection: turn into, alignment, marks, link, AI. Alt+F10 focuses it |
| Context toolbars | Link (caret in a link), image (alt text, caption, size), table (rows, columns, header), code block (language, copy) |
| Mentions | `@` lists `workspace.mentionMembers`; stored as `mention` nodes (`data-id`, `data-label`) |
| Find & replace | Mod-F or the header search button; replace hidden when read-only |
| Outline | `BlockEditorOutline` part; the sidebar's `outline` tab |
| Markdown | Plain-text paste that looks like Markdown becomes blocks; header menu copies or downloads `.md` |

Styles are tokens on `.block-editor` (`--block-editor-font-size`, `-measure`, `-block-gap`, …); `data-density="compact"` tightens them (the preview uses it).

## Pack authors

- A pack's `nodes` are its schema; saves record the enabled packs' node names in `metadata.enabledNodeTypes`.
- Give block nodes a `renderMarkdown(node, helpers)`. Without one the export falls back to the node's children (`withMarkdownFallback`), which keeps the text but drops the node's own meaning.
- Use `withDataAttributeSerialization` (pack-kit) so attributes round-trip through HTML.

## Public surface

| Entry | Contents |
|-------|----------|
| `@publikit/block-editor` | Root, session, composer, parts, preset, preview, HTML render, types |
| `@publikit/block-editor/pack-kit` | Pack author helpers (`withDataAttributeSerialization`, …) |
| `@publikit/block-editor/testing` | Fixture editor helpers |
| `@publikit/block-editor/styles.css` | Editor styles and Tailwind sources |
| `@publikit/block-editor/styles/editor.css` | Scoped styles for static HTML |
| `@publikit/block-editor/i18n/*.json` | Translation catalogs (`en`, `tr`, `ar`) |

## Preview

| API | Use |
|-----|-----|
| `BlockEditorPreview` | In-app detail (read-only TipTap + NodeViews) |
| `renderBlockEditorHtml` | Article / print / export HTML |
| `resolveEditorPackBindings` | Registry + `enabledNodeTypes` / content scan |

The standalone preview and HTML helper need no QueryClientProvider.
`BlockEditorPreview` renders a placeholder during SSR and mounts TipTap
on the client. Call `renderBlockEditorHtml` for JSON in a browser with a DOM.
It throws in a plain Node process to prevent empty exports. React Query
remains an install-time peer of the package. Use the host's existing query
client for sessions, including split panes.

Pass the stored `schemaVersion` and the same pack registry to both renderers.
The registry is matched against the union of `enabledNodeTypes` and the actual
body, so a retained block can still render after authoring is turned off.
Explicit `packs` take precedence. JSON strings are decoded before migration.
Legacy HTML strings pass through the HTML helper unchanged. Sanitize untrusted
HTML at the host boundary before displaying it.

## AI boundary

The package owns document-side AI tools and UX: selection, commands, diff,
preview, accept/reject, loading, and applying edits. Hosts inject
`BlockEditorAiService`, whose semantic methods return normalized results.

Provider prompts, endpoints, tenant policy, model-output cleanup, response
parsing, and observability metadata stay in the host adapter. Domain packs can
add tools through `runTool(tool, input)` without adding domain knowledge to the
editor core.

## Structure

```
src/
├── host/          BlockEditorRoot
├── surface/       composer · parts · layouts · presets
├── session/       BlockEditorSession
├── preview/       BlockEditorPreview
├── editor/        TipTap runtime, HostBridge, extensions
├── ai/            Optional AI provider (semantic tasks via services.ai)
├── lib/ · types/ · i18n/ · styles/
├── pack-kit.ts
└── index.ts
```

Composition guide · [`docs/PACKAGE_READY.md`](./docs/PACKAGE_READY.md).

## Host extensions

- Supply the entity adapter, extension packs, services and activity panel.
- `BlockEditor` `defaultSidebarTab` (`properties` | `outline` | `activity`) picks the sidebar tab shown first
- Proofread panel → `components.ProofreadPanel` (sidebar tab plus header action). It reads the text with `getDocumentText`, shows places with `setDocumentTextMarks` / `setTitleMarks` and edits through `replaceDocumentText` / `replaceTitleText`
- Sidebar property cards → `components.SidebarProperties` (the host saves changes)
