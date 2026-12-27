/**
 * Canonical Docs/Journal full-page experience — composed from public BlockEditor* parts.
 * Split view, collections, and auto-create stay here (route-level, multi-session).
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { Loader2 } from 'lucide-react';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@publikit/ui';
import {
  useEntityId,
  useEditorNavigate,
  useEditorNavigation,
  useEditorCurrentWorkspace,
  useEditorFeature,
  useEditorOptionalComponents,
} from '../../host/BlockEditorRootContext';
import { useEditorI18n } from '../../i18n/useEditorI18n';
import { BlockEditorSession, useCreateEntity } from '../../session';
import { BlockEditorComposer } from '../composer/BlockEditorComposer';
import { BlockEditorSidebarLayout } from '../layouts/BlockEditorSidebarLayout';
import { BlockEditorContent } from '../parts/BlockEditorContent';
import { BlockEditorFooter } from '../parts/BlockEditorFooter';
import { BlockEditorHeader } from '../parts/BlockEditorHeader';
import { BlockEditorHeaderAddNew } from '../parts/BlockEditorHeaderAddNew';
import { BlockEditorHeaderCollectionsToggle } from '../parts/BlockEditorHeaderCollectionsToggle';
import { BlockEditorHeaderProofread } from '../parts/BlockEditorHeaderProofread';
import { BlockEditorRecoveryBanner } from '../parts/BlockEditorRecoveryBanner';
import { BlockEditorSidebar, type BlockEditorSidebarTab } from '../parts/BlockEditorSidebar';
import { BlockEditorTitle } from '../parts/BlockEditorTitle';
import { CollectionsLayout } from '../CollectionsLayout';

function SessionLoadingFallback() {
  const { t } = useEditorI18n();
  return (
    <div className="flex h-full flex-col items-center justify-center bg-background">
      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      <p className="mt-2 text-sm text-muted-foreground">{t('chrome.loading')}</p>
    </div>
  );
}

function SessionSurface({
  withSidebar,
  sidebarTab,
  onAddNew,
  collectionsOpen,
  onToggleCollections,
  enablePublishingActions,
}: {
  withSidebar: boolean;
  sidebarTab?: BlockEditorSidebarTab;
  onAddNew?: () => void;
  collectionsOpen?: boolean;
  onToggleCollections?: () => void;
  enablePublishingActions: boolean;
}) {
  const { ProofreadPanel } = useEditorOptionalComponents();
  const canvas = (
    <>
      <BlockEditorTitle />
      <BlockEditorContent />
      <BlockEditorFooter />
    </>
  );

  return (
    <div className="flex h-full w-full min-w-0 flex-col bg-background">
      <BlockEditorComposer enablePublishingActions={enablePublishingActions}>
        <BlockEditorRecoveryBanner />
        <div className="flex h-full min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden bg-background">
          <BlockEditorHeader
            start={
              onToggleCollections ? (
                <BlockEditorHeaderCollectionsToggle
                  open={Boolean(collectionsOpen)}
                  onToggle={onToggleCollections}
                />
              ) : undefined
            }
            end={
              <>
                {withSidebar && ProofreadPanel ? <BlockEditorHeaderProofread /> : null}
                {onAddNew ? <BlockEditorHeaderAddNew onAddNew={onAddNew} /> : null}
              </>
            }
          />
          {withSidebar ? (
            <BlockEditorSidebarLayout sidebar={<BlockEditorSidebar defaultTab={sidebarTab} />}>
              {canvas}
            </BlockEditorSidebarLayout>
          ) : (
            <div className="flex h-full min-h-0 w-full min-w-0 flex-1 flex-col border-e border-border">
              {canvas}
            </div>
          )}
        </div>
      </BlockEditorComposer>
    </div>
  );
}

function SessionTree({
  entityId,
  isRouteSession,
  closeNavigateTo,
  onClosed,
  withSidebar,
  sidebarTab,
  onAddNew,
  collectionsOpen,
  onToggleCollections,
  enablePublishingActions,
}: {
  entityId: string;
  isRouteSession: boolean;
  closeNavigateTo?: string;
  onClosed?: () => void;
  withSidebar: boolean;
  sidebarTab?: BlockEditorSidebarTab;
  onAddNew?: () => void;
  collectionsOpen?: boolean;
  onToggleCollections?: () => void;
  enablePublishingActions: boolean;
}) {
  return (
    <BlockEditorSession
      entityId={entityId}
      isRouteSession={isRouteSession}
      closeNavigateTo={closeNavigateTo}
      onClosed={onClosed}
      fallback={<SessionLoadingFallback />}
    >
      <SessionSurface
        withSidebar={withSidebar}
        sidebarTab={sidebarTab}
        onAddNew={onAddNew}
        collectionsOpen={collectionsOpen}
        onToggleCollections={onToggleCollections}
        enablePublishingActions={enablePublishingActions}
      />
    </BlockEditorSession>
  );
}

export interface BlockEditorProps {
  /** Sidebar tab shown first, e.g. `activity` when the page was opened from a comment link. */
  defaultSidebarTab?: BlockEditorSidebarTab;
}

export function BlockEditor({ defaultSidebarTab }: BlockEditorProps = {}) {
  const { t } = useEditorI18n();

  const entityId = useEntityId();
  const navigate = useEditorNavigate();
  const { basePath = '', autoCreate = false } = useEditorNavigation();
  const currentWorkspace = useEditorCurrentWorkspace();
  const enableCollections = useEditorFeature('enableCollections');
  const enableSplitView = useEditorFeature('enableSplitView');
  const { CollectionsPanel } = useEditorOptionalComponents();
  const { createEntity, isCreating } = useCreateEntity();

  const [collectionsWindowOpen, setCollectionsOpen] = useState(false);
  const [splitEntityId, setSplitEntityId] = useState<string | null>(null);
  const hasAutoCreated = useRef(false);

  // Drop the split pane when split view is disabled or the split entity became the route entity.
  if (splitEntityId && (!enableSplitView || splitEntityId === entityId)) {
    setSplitEntityId(null);
  }

  const collectionsOpen = Boolean(enableCollections && collectionsWindowOpen && CollectionsPanel);
  const shouldUseDatabase = Boolean(currentWorkspace?.id);
  const showSplit = Boolean(enableSplitView && entityId && splitEntityId);

  useEffect(() => {
    if (!autoCreate || !basePath) return;
    const isOnEditorRoute =
      typeof window !== 'undefined' && window.location.pathname.includes(basePath);

    if (!entityId && !isCreating && shouldUseDatabase && !hasAutoCreated.current && isOnEditorRoute) {
      hasAutoCreated.current = true;
      void createEntity(t('chrome.untitled')).then((newId) => {
        if (newId) {
          navigate(`${basePath}/${newId}`, { replace: true });
        }
      });
    }
  }, [
    autoCreate,
    basePath,
    createEntity,
    entityId,
    isCreating,
    navigate,
    shouldUseDatabase,
    t,
  ]);

  useEffect(() => {
    if (entityId) {
      hasAutoCreated.current = false;
    }
  }, [entityId]);

  const handleCreateSplit = useCallback(async () => {
    if (!enableSplitView || !basePath) return;
    const newId = await createEntity(t('chrome.untitled'));
    if (!newId) return;
    if (!entityId) {
      navigate(`${basePath}/${newId}`, { replace: true });
      return;
    }
    setSplitEntityId(newId);
  }, [basePath, createEntity, enableSplitView, entityId, navigate, t]);

  const clearSplit = useCallback(() => setSplitEntityId(null), []);

  const toggleCollections = enableCollections
    ? () => setCollectionsOpen((open) => !open)
    : undefined;

  if (!entityId) {
    return (
      <div className="flex h-full flex-col items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        <p className="mt-2 text-sm text-muted-foreground">
          {autoCreate ? t('chrome.creating') : t('chrome.loading')}
        </p>
      </div>
    );
  }

  const editorArea = showSplit && splitEntityId ? (
    <ResizablePanelGroup className="h-full">
      <ResizablePanel defaultSize={50} minSize={30} className="border-e border-border">
        <SessionTree
          entityId={entityId}
          isRouteSession
          closeNavigateTo={`${basePath}/${splitEntityId}`}
          onClosed={clearSplit}
          withSidebar={false}
          onAddNew={enableSplitView ? handleCreateSplit : undefined}
          collectionsOpen={enableCollections ? collectionsOpen : undefined}
          onToggleCollections={toggleCollections}
          enablePublishingActions={shouldUseDatabase}
        />
      </ResizablePanel>
      <ResizableHandle />
      <ResizablePanel defaultSize={50} minSize={30}>
        <SessionTree
          entityId={splitEntityId}
          isRouteSession={false}
          onClosed={clearSplit}
          withSidebar={false}
          enablePublishingActions={shouldUseDatabase}
        />
      </ResizablePanel>
    </ResizablePanelGroup>
  ) : (
    <SessionTree
      entityId={entityId}
      isRouteSession
      withSidebar
      sidebarTab={defaultSidebarTab}
      onAddNew={enableSplitView ? handleCreateSplit : undefined}
      collectionsOpen={enableCollections ? collectionsOpen : undefined}
      onToggleCollections={toggleCollections}
      enablePublishingActions={shouldUseDatabase}
    />
  );

  if (collectionsOpen && enableCollections && CollectionsPanel) {
    return (
      <CollectionsLayout collectionsPanel={<CollectionsPanel />}>
        {editorArea}
      </CollectionsLayout>
    );
  }

  return <div className="h-full w-full">{editorArea}</div>;
}
