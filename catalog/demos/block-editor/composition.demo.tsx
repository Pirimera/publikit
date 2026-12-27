import { useState, type ReactNode } from 'react';
import { Button, Skeleton } from '@publikit/ui';
import {
  BlockEditorComposer,
  BlockEditorContent,
  BlockEditorFooter,
  BlockEditorHeader,
  BlockEditorHeaderAddNew,
  BlockEditorHeaderCollectionsToggle,
  BlockEditorHeaderProofread,
  BlockEditorOutline,
  BlockEditorRecoveryBanner,
  BlockEditorSession,
  BlockEditorSidebar,
  BlockEditorSidebarLayout,
  BlockEditorTitle,
  saveRecoveryData,
  useBlockEditorComposer,
  useBlockEditorSession,
  type EditorOptionalComponents,
} from '@publikit/block-editor';
import { defineDemo } from '../../kit';
import { HANDBOOK_DOC, SHORT_DOC, UNSAVED_DOC } from './documents';
import { DemoActivityPanel, DemoMediaPicker, DemoProofreadPanel, DemoSidebarProperties, EditorHost } from './host';
import { createMemoryAdapter, demoPage, type DemoPage } from './services';

const SLOTS = { MediaPicker: DemoMediaPicker, ActivityPanel: DemoActivityPanel, SidebarProperties: DemoSidebarProperties };
const PROOFREAD_SLOTS = { ...SLOTS, ProofreadPanel: DemoProofreadPanel };

function notesAdapter() {
  return createMemoryAdapter([demoPage('notes', 'Stand-up notes', SHORT_DOC)]);
}

/** Host, session and composer around the parts a story arranges. */
function Composition({
  pages,
  entityId = 'notes',
  components = SLOTS,
  children,
}: {
  pages?: readonly DemoPage[];
  entityId?: string;
  components?: EditorOptionalComponents;
  children: ReactNode;
}) {
  const [adapter] = useState(() => (pages ? createMemoryAdapter(pages) : notesAdapter()));
  return (
    <div className="h-full">
      <EditorHost adapter={adapter} entityId={entityId} components={components}>
        <BlockEditorSession entityId={entityId} isRouteSession fallback={<LoadingFallback />}>
          <BlockEditorComposer enablePublishingActions={false}>{children}</BlockEditorComposer>
        </BlockEditorSession>
      </EditorHost>
    </div>
  );
}

function LoadingFallback() {
  return (
    <div className="space-y-3 p-6" role="status" aria-label="Loading the page">
      <Skeleton className="h-8 w-1/2" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-4/5" />
    </div>
  );
}

function ContentOnly() {
  return (
    <Composition>
      <div className="flex h-full flex-col">
        <BlockEditorContent />
      </div>
    </Composition>
  );
}

function TitleContentFooter() {
  return (
    <Composition>
      <div className="flex h-full flex-col">
        <BlockEditorTitle />
        <BlockEditorContent />
        <BlockEditorFooter />
      </div>
    </Composition>
  );
}

function HeaderSlots() {
  const [collectionsOpen, setCollectionsOpen] = useState(false);
  const [added, setAdded] = useState(0);
  return (
    <Composition>
      <div className="flex h-full flex-col">
        <BlockEditorHeader
          start={<BlockEditorHeaderCollectionsToggle open={collectionsOpen} onToggle={() => setCollectionsOpen((open) => !open)} />}
          end={<BlockEditorHeaderAddNew onAddNew={() => setAdded((count) => count + 1)} />}
        />
        <p className="border-b border-border px-4 py-2 text-xs text-muted-foreground" aria-live="polite">
          Collections {collectionsOpen ? 'open' : 'closed'} · “Add new” pressed {added} times
        </p>
        <BlockEditorTitle />
        <BlockEditorContent />
      </div>
    </Composition>
  );
}

function SidebarLayout() {
  return (
    <Composition pages={[demoPage('handbook', 'Weekly planning', HANDBOOK_DOC)]} entityId="handbook">
      <div className="flex h-full flex-col">
        <BlockEditorHeader />
        <BlockEditorSidebarLayout sidebar={<BlockEditorSidebar />} mainDefaultSize={60} sidebarDefaultSize={40}>
          <BlockEditorTitle />
          <BlockEditorContent />
          <BlockEditorFooter />
        </BlockEditorSidebarLayout>
      </div>
    </Composition>
  );
}

function Proofread() {
  return (
    <Composition pages={[demoPage('handbook', 'Weekly planning', HANDBOOK_DOC)]} entityId="handbook" components={PROOFREAD_SLOTS}>
      <div className="flex h-full flex-col">
        <BlockEditorHeader end={<BlockEditorHeaderProofread />} />
        <BlockEditorSidebarLayout sidebar={<BlockEditorSidebar />} mainDefaultSize={60} sidebarDefaultSize={40}>
          <BlockEditorTitle />
          <BlockEditorContent />
        </BlockEditorSidebarLayout>
      </div>
    </Composition>
  );
}

function SidebarAlone() {
  return (
    <Composition>
      <div className="h-full w-56">
        <BlockEditorSidebar />
      </div>
    </Composition>
  );
}

function OutlineBesideContent() {
  return (
    <Composition pages={[demoPage('handbook', 'Weekly planning', HANDBOOK_DOC)]} entityId="handbook">
      <div className="flex h-full">
        <aside className="w-56 shrink-0 overflow-y-auto border-e p-2">
          <BlockEditorOutline />
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <BlockEditorContent />
        </div>
      </div>
    </Composition>
  );
}

function RecoveryBanner() {
  // A local copy newer than the stored page, as a crashed tab leaves behind.
  useState(() => saveRecoveryData('notes', 'Stand-up notes', JSON.stringify(UNSAVED_DOC), '1'));
  return (
    <Composition>
      <div className="flex h-full flex-col">
        <BlockEditorRecoveryBanner />
        <BlockEditorTitle />
        <BlockEditorContent />
        <BlockEditorFooter />
      </div>
    </Composition>
  );
}

function SessionFallback() {
  const [adapter] = useState(() => createMemoryAdapter([], { neverLoads: true }));
  return (
    <div className="h-full">
      <EditorHost adapter={adapter} entityId="notes">
        <BlockEditorSession entityId="notes" fallback={<LoadingFallback />}>
          <BlockEditorComposer>
            <BlockEditorContent />
          </BlockEditorComposer>
        </BlockEditorSession>
      </EditorHost>
    </div>
  );
}

function OwnToolbar() {
  const { isSaving, justSaved, saveEntity } = useBlockEditorSession();
  const { title, stats, canUndo, canRedo, undo, redo } = useBlockEditorComposer();
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-2 text-sm">
      <span className="min-w-0 flex-1 truncate font-medium">{title || 'Untitled'}</span>
      <span className="text-xs text-muted-foreground" aria-live="polite">
        {isSaving ? 'Saving…' : justSaved ? 'Saved' : `${stats.words} words`}
      </span>
      <Button size="sm" variant="outline" onClick={undo} disabled={!canUndo}>
        Undo
      </Button>
      <Button size="sm" variant="outline" onClick={redo} disabled={!canRedo}>
        Redo
      </Button>
      <Button size="sm" onClick={() => void saveEntity()}>
        Save now
      </Button>
    </div>
  );
}

function OwnChrome() {
  return (
    <Composition>
      <div className="flex h-full flex-col">
        <OwnToolbar />
        <BlockEditorContent />
      </div>
    </Composition>
  );
}

export default defineDemo({
  entry: '@publikit/block-editor',
  title: 'Block Editor parts',
  description:
    'The pieces the `BlockEditor` preset is built from. `BlockEditorSession` loads one entity, takes the lock and autosaves; `BlockEditorComposer` holds the working title and body; the parts read from both, so a host can arrange them or replace any of them.',
  covers: [
    'BlockEditorSession',
    'BlockEditorComposer',
    'BlockEditorHeader',
    'BlockEditorHeaderAddNew',
    'BlockEditorHeaderCollectionsToggle',
    'BlockEditorHeaderProofread',
    'BlockEditorTitle',
    'BlockEditorContent',
    'BlockEditorFooter',
    'BlockEditorSidebar',
    'BlockEditorSidebarLayout',
    'BlockEditorOutline',
    'BlockEditorRecoveryBanner',
  ],
  stories: [
    { name: 'Content only', description: 'Session, composer and the body. No title, header or footer.', height: 320, render: ContentOnly },
    { name: 'Title, content and footer', height: 380, render: TitleContentFooter },
    {
      name: 'Header with slots',
      description: 'The header carries save state, the menu and close; `start` and `end` take the collections toggle and the add button, which report to the host.',
      height: 420,
      render: HeaderSlots,
    },
    {
      name: 'Sidebar layout',
      description: 'A resizable split with custom default sizes (60 / 40). The sidebar shows host property and activity slots.',
      height: 620,
      render: SidebarLayout,
    },
    {
      name: 'Proofread panel',
      description: 'The header action opens the host panel in the sidebar. The panel reads the plain text and marks places in it; the document does not change.',
      height: 620,
      render: Proofread,
    },
    { name: 'Sidebar alone', description: 'In a narrow column the tab labels collapse to icons.', height: 420, render: SidebarAlone },
    {
      name: 'Outline beside the content',
      description: 'The table of contents the sidebar shows, placed by the host. It follows the headings as they are typed; pressing one moves the caret there.',
      height: 420,
      render: OutlineBesideContent,
    },
    {
      name: 'Recovery banner',
      description: 'A local copy that differs from the stored page: restore it or discard it.',
      height: 380,
      render: RecoveryBanner,
    },
    { name: 'Session fallback', description: 'The entity never arrives: the session shows `fallback` and mounts no children.', height: 240, render: SessionFallback },
    {
      name: 'Own chrome from the hooks',
      description: '`useBlockEditorSession` and `useBlockEditorComposer` give save state, word count and undo to a toolbar the host writes itself.',
      height: 360,
      render: OwnChrome,
    },
  ],
});
