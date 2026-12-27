/**
 * One-entity editor session — React Query document + autosave + lock + collab.
 */

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useEditorI18n } from '../i18n/useEditorI18n';
import { Button } from '@publikit/ui';
import { toast } from '@publikit/ui/toast';
import {
  useEntityAdapter,
  useBlockEditorSeed,
  useEditorUser,
  useEditorCurrentWorkspace,
  useEditorNavigation,
  useEditorCloseFallbackPath,
  useEditorServices,
} from '../host/BlockEditorRootContext';
import { noopCollabBackend } from '../lib/collaboration/noopCollabBackend';
import { useCollaboration } from '../lib/collaboration';
import { clearRecoveryData, recoveryId, saveRecoveryData } from '../lib/storage';
import type { Collaborator, ContentStatus, EditorEntity } from '../types';
import type { MetadataWriteStatus } from '../types/config-provider';
import { PendingEditorContent } from '../editor/hooks/useEditorPersistence';
import { CURRENT_SCHEMA_VERSION } from '../lib/contentSchema';
import { useAutosave } from './useAutosave';
import { useEditorLock } from './useEditorLock';
import { useEntityDocument } from './useEntityDocument';
import { useEntitySave } from './useEntitySave';
import { mergeServerOwnedFields } from './mapEntityDocument';
import { useRecovery } from './useRecovery';
import { useViewUpdateSubscription } from './useViewUpdateSubscription';
import { BlockEditorSessionContext, type BlockEditorSessionValue } from './BlockEditorSessionContext';

export interface BlockEditorSessionProps {
  entityId: string | undefined;
  /** When true, closing navigates away (primary route session). */
  isRouteSession?: boolean;
  /**
   * When the route session closes, navigate here instead of `closeFallbackPath`
   * (e.g. promote the split pane).
   */
  closeNavigateTo?: string;
  /** Called after a successful close (clear split pane, etc.). */
  onClosed?: () => void;
  /** Shown while the entity is loading or missing; when set, children are not mounted yet. */
  fallback?: ReactNode;
  children: ReactNode;
}

export function BlockEditorSession(props: BlockEditorSessionProps) {
  const adapter = useEntityAdapter();
  const workspace = useEditorCurrentWorkspace();
  const user = useEditorUser();
  const key = recoveryId(adapter.entityType, workspace?.id, user?.id, props.entityId ?? '');
  return <DocumentSession key={key} recoveryKey={key} {...props} />;
}

function DocumentSession({
  recoveryKey,
  entityId,
  isRouteSession = true,
  closeNavigateTo,
  onClosed,
  fallback,
  children,
}: BlockEditorSessionProps & { recoveryKey: string }) {
  const { t, i18n } = useEditorI18n();
  const language = i18n.language;
  const adapter = useEntityAdapter();
  const initialEntity = useBlockEditorSeed();
  const user = useEditorUser();
  const workspace = useEditorCurrentWorkspace();
  const { collaboration: collabBackend, errors } = useEditorServices();
  const { navigate } = useEditorNavigation();
  const closeFallbackPath = useEditorCloseFallbackPath();
  const workspaceId = workspace?.id;
  const userId = user?.id;
  const userColor = (collabBackend ?? noopCollabBackend).presenceColorFromId(
    userId ?? 'anonymous',
  );

  const [workingEntity, setWorkingEntity] = useState<EditorEntity | null>(null);
  const [localDirty, setLocalDirty] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const pendingContent = useRef<(() => void) | null>(null);
  const registerFlush = useCallback((flush: () => void) => {
    pendingContent.current = flush;
    return () => {
      if (pendingContent.current === flush) pendingContent.current = null;
    };
  }, []);
  const workingRef = useRef<EditorEntity | null>(null);
  useLayoutEffect(() => {
    workingRef.current = workingEntity;
  }, [workingEntity]);

  const isDirty = localDirty;
  const seed =
    isRouteSession && initialEntity != null ? initialEntity : null;

  const documentQuery = useEntityDocument({
    entityId,
    workspaceId,
    initialEntity: seed,
    isDirty,
    enabled: Boolean(entityId && workspaceId),
  });

  const rawRef = useRef<unknown | null>(null);
  useLayoutEffect(() => {
    rawRef.current = documentQuery.rawEntity;
  }, [documentQuery.rawEntity]);

  // Hydrate working copy from server when not dirty — adjusted during render when the
  // server copy, entity or dirty flag changes (null = not hydrated yet, so mount runs too).
  const serverEntity = documentQuery.serverEntity;
  const workingEntityId = workingEntity?.id;
  const [hydratedFrom, setHydratedFrom] = useState<{
    serverEntity: EditorEntity | null;
    entityId: string | undefined;
    isDirty: boolean;
    workingEntityId: string | undefined;
  } | null>(null);
  if (
    hydratedFrom === null ||
    hydratedFrom.serverEntity !== serverEntity ||
    hydratedFrom.entityId !== entityId ||
    hydratedFrom.isDirty !== isDirty ||
    hydratedFrom.workingEntityId !== workingEntityId
  ) {
    const serverChanged = hydratedFrom?.serverEntity !== serverEntity;
    setHydratedFrom({ serverEntity, entityId, isDirty, workingEntityId });
    if (serverEntity && entityId && serverEntity.id === entityId) {
      if (!(isDirty && workingEntityId === entityId)) {
        setWorkingEntity(serverEntity);
        setLocalDirty(false);
      } else if (serverChanged) {
        // Editing locally: keep title/body, take what only the server writes.
        setWorkingEntity((prev) =>
          prev && prev.id === entityId
            ? mergeServerOwnedFields(prev, serverEntity, {
                adoptVersion: prev.collaborationMode === 'collaborative',
              })
            : prev,
        );
      }
    }
  }

  const unsupported = (serverEntity?.storedSchemaVersion ?? 0) > CURRENT_SCHEMA_VERSION;
  const dbCollaborationMode = workingEntity?.collaborationMode || 'locked';
  const displayName = user?.name || t('chrome.anonymousUser');

  const collab = useCollaboration({
    entityId,
    userId,
    userName: displayName,
    userColor,
    avatarUrl: user?.avatar,
    dbCollaborationMode,
    enabled: Boolean(workingEntity && !unsupported && entityId && userId && workspaceId),
    collabEntityType: adapter.collaborationEntityType,
    setCollaborationMode: adapter.setCollaborationMode,
  });

  const reloadAfterConflictRef = useRef<() => void>(() => undefined);

  // Apply a server result now (the ref) and on the next render (state): queued
  // body saves read the version from the ref when they run.
  const adoptPatch = useCallback((id: string, patch: Partial<EditorEntity>) => {
    if (workingRef.current?.id === id) {
      workingRef.current = { ...workingRef.current, ...patch };
    }
    setWorkingEntity((prev) => (prev && prev.id === id ? { ...prev, ...patch } : prev));
  }, []);
  const patchDocumentCache = documentQuery.patchCache;

  const lastRecoveryWriteAtRef = useRef(0);
  const writeRecovery = useCallback((payload: EditorEntity) => {
    const result = saveRecoveryData(
      recoveryKey,
      payload.title,
      payload.content,
      payload.version,
    );
    if (result.status === 'failed') {
      errors?.report(result.error, { scope: 'recovery-save' });
    }
    lastRecoveryWriteAtRef.current = Date.now();
  }, [errors, recoveryKey]);

  const { save, queueWrite, isSaving } = useEntitySave({
    entityId,
    getRawEntity: () => rawRef.current,
    getExpectedVersion: () => workingRef.current?.version,
    onConflict: () => reloadAfterConflictRef.current(),
    onSynced: (entity, synced) => {
      const current = workingRef.current;
      if (!current || current.id !== entity.id) return;
      if (current.title === entity.title && current.content === entity.content) {
        clearRecoveryData(recoveryKey);
        setLocalDirty(false);
      } else {
        // A completed save must not replace newer keystrokes with its cached body.
        writeRecovery({ ...current, version: synced.version });
      }
      adoptPatch(entity.id, {
        version: synced.version,
        ...(synced.updatedAt ? { updatedAt: synced.updatedAt } : {}),
      });
    },
  });

  const autosaveEnabled = !(collab.isCollaborating && !collab.isSyncAuthority);

  const autosave = useAutosave<EditorEntity>({
    enabled: Boolean(workspaceId && autosaveEnabled),
    onSchedule: (payload) => {
      // Throttle localStorage recovery while typing; flush always persists a copy.
      const now = Date.now();
      if (
        payload.autoSave &&
        lastRecoveryWriteAtRef.current !== 0 &&
        now - lastRecoveryWriteAtRef.current < 5_000
      ) {
        return;
      }
      writeRecovery(payload);
    },
    save: (payload) => {
      writeRecovery({ ...payload, version: workingRef.current?.version });
      return save(payload);
    },
  });

  // Register after autosave so its unmount flush starts before lock cleanup.
  const { hasLock, releaseCurrent } = useEditorLock({
    entityId,
    waitForSave: autosave.waitForSave,
    shouldLock: Boolean(workingEntity) && !unsupported && dbCollaborationMode !== 'collaborative',
    enabled: Boolean(entityId && workspaceId),
  });

  // Reload strategy: the server copy wins and local unsaved edits are dropped.
  // Merging local edits into the newer server copy is planned (see docs/PACKAGE_READY.md).
  const invalidateDocument = documentQuery.invalidate;
  const reloadAfterConflict = useCallback(async () => {
    autosave.reset();
    clearRecoveryData(recoveryKey);
    await invalidateDocument();
    setLocalDirty(false);
    toast.error(t('chrome.toasts.conflict'));
  }, [autosave, invalidateDocument, recoveryKey, t]);

  const handleConflict = useCallback(() => {
    void reloadAfterConflict();
  }, [reloadAfterConflict]);

  useEffect(() => {
    reloadAfterConflictRef.current = handleConflict;
  }, [handleConflict]);

  const updateEntity = useCallback(
    (updates: Partial<EditorEntity>) => {
      const prev = workingRef.current;
      if (!prev || unsupported) return;
      const next = { ...prev, ...updates };
      workingRef.current = next;
      setLocalDirty(true);
      setWorkingEntity(next);
      if (workspaceId) autosave.schedule(next, !next.autoSave);
    },
    [autosave, unsupported, workspaceId],
  );

  const applyRestore = useCallback(
    (restored: Pick<EditorEntity, 'title' | 'content'>) => updateEntity({ ...restored, autoSave: true }),
    [updateEntity],
  );

  const recovery = useRecovery({
    entityId: entityId && !unsupported ? recoveryKey : undefined,
    serverVersion: workingEntity?.version,
    applyRestore,
  });

  const { checkRecovery } = recovery;
  useEffect(() => {
    if (!documentQuery.serverEntity || !entityId) return;
    if (isDirty) return;
    checkRecovery(documentQuery.serverEntity.content, documentQuery.serverEntity.title);
  }, [
    documentQuery.dataUpdatedAt,
    documentQuery.serverEntity,
    entityId,
    isDirty,
    checkRecovery,
  ]);
  // Peers' writes (body saves by the sync peer, channel, schedule, publish) refresh
  // the server copy; hydration merges what only the server writes. While collaborating
  // this stays on even when dirty — Yjs owns the body, the row owns the rest.
  useViewUpdateSubscription({
    entityId,
    workspaceId,
    enabled:
      Boolean(entityId && workspaceId) &&
      (collab.isCollaborating || (!hasLock && !isDirty && !autosave.hasPending())),
    onRemoteUpdate: documentQuery.invalidate,
  });

  // Status is local until the next save (or publish) writes it.
  const changeStatus = useCallback((status: ContentStatus) => {
    const current = workingRef.current;
    if (current) adoptPatch(current.id, { status });
  }, [adoptPatch]);

  // Field writes (channel, schedule, publish) run in the save queue after any pending
  // autosave. They never touch the body version, so they cannot conflict with body
  // saves — this editor's or, in collaborative mode, the sync peer's.
  const runQueuedWrite = useCallback(
    async <T,>(
      write: (id: string) => Promise<T | void>,
      toEditorPatch: (result: T | void) => Partial<EditorEntity>,
    ): Promise<MetadataWriteStatus> => {
      const target = workingRef.current;
      if (!target || !workspaceId) return 'failed';
      pendingContent.current?.();
      if (!(await autosave.flush())) return 'failed';
      pendingContent.current?.();
      if (autosave.hasPending()) return 'failed';
      const outcome = await queueWrite(target.id, () => write(target.id));
      if (outcome.status !== 'saved') return outcome.status;
      const patch = toEditorPatch(outcome.result);
      // Cache and working copy get the same fields, so a re-hydration from the
      // cache cannot drop the change.
      patchDocumentCache((current) => ({ ...current, editor: { ...current.editor, ...patch } }));
      adoptPatch(target.id, patch);
      void invalidateDocument();
      return 'saved';
    },
    [adoptPatch, autosave, invalidateDocument, patchDocumentCache, queueWrite, workspaceId],
  );

  const writeMetadata = useCallback(
    (metadata: Record<string, unknown>, editorPatch: Partial<EditorEntity>) =>
      runQueuedWrite(
        (id) => adapter.update(id, adapter.fromDocument({ metadata })),
        () => editorPatch,
      ),
    [adapter, runQueuedWrite],
  );

  const assignChannel = useCallback(
    (channelId: string | null) =>
      writeMetadata({ channelId }, { channelId: channelId ?? undefined }),
    [writeMetadata],
  );

  const schedulePublish = useCallback(
    async (date: Date) => {
      const scheduledAt = date.toISOString();
      const status = await writeMetadata({ scheduledAt }, { scheduledAt });
      if (status === 'saved') {
        toast.success(
          t('chrome.toasts.scheduled', {
            date: date.toLocaleString(language, { dateStyle: 'medium', timeStyle: 'short' }),
          }),
        );
      } else if (status === 'failed') {
        toast.error(t('chrome.toasts.scheduleFailed'));
      }
    },
    [t, language, writeMetadata],
  );

  const publishEntity = useCallback(async () => {
    if (!workingRef.current || !workspaceId) {
      toast.error(t('chrome.toasts.publishNeedSave'));
      return;
    }
    const publish = adapter.publish;
    if (!publish) {
      toast.error(t('chrome.toasts.publishUnsupported'));
      return;
    }
    const status = await runQueuedWrite<{ publishedAt?: string }>(
      (id) => publish.call(adapter, id),
      (result) => ({
        status: 'published',
        publishedAt: (result && result.publishedAt) || new Date().toISOString(),
      }),
    );
    if (status === 'saved') {
      toast.success(
        t('chrome.toasts.published', { entity: adapter.entityLabel || adapter.entityType }),
      );
    } else if (status === 'failed') {
      toast.error(t('chrome.toasts.publishFailed'));
    }
  }, [adapter, runQueuedWrite, t, workspaceId]);

  const saveEntity = useCallback(async () => {
    pendingContent.current?.();
    const target = workingRef.current;
    if (!target || !workspaceId) return;
    // While collaborating only the sync peer writes the body (it holds the merged
    // Yjs document); another peer's save would just race it.
    if (collab.isCollaborating && !collab.isSyncAuthority) {
      toast(t('chrome.toasts.savedByCollaborator'));
      return;
    }
    const ok = await autosave.saveNow(target);
    const current = workingRef.current;
    if (ok && current?.title === target.title && current.content === target.content) {
      setJustSaved(true);
      toast.success(t('chrome.toasts.saved'));
      setTimeout(() => setJustSaved(false), 2000);
    }
  }, [autosave, collab.isCollaborating, collab.isSyncAuthority, t, workspaceId]);

  const closeEntity = useCallback(async () => {
    const target = workingRef.current;
    if (!target || !entityId) return;

    pendingContent.current?.();
    if (!(await autosave.flush())) return;
    pendingContent.current?.();
    if (autosave.hasPending()) return;
    await releaseCurrent();

    if (isRouteSession) {
      navigate(closeNavigateTo || closeFallbackPath, { replace: true });
      onClosed?.();
    } else {
      onClosed?.();
    }
  }, [
    autosave,
    closeFallbackPath,
    closeNavigateTo,
    entityId,
    isRouteSession,
    navigate,
    onClosed,
    releaseCurrent,
  ]);

  const isLoading = documentQuery.isLoading && !workingEntity;

  const value = useMemo<BlockEditorSessionValue>(
    () => ({
      entityId,
      entity: workingEntity,
      isLoading,
      hasRecoveryData: recovery.hasRecoveryData,
      isSaving,
      justSaved,
      hasLock,
      userId,
      currentUser: {
        name: displayName,
        color: userColor,
      },
      isCollaborating: collab.isCollaborating,
      collaborationConnected: collab.isConnected,
      collaborators: collab.collaborators as Collaborator[],
      ydoc: collab.ydoc,
      provider: collab.provider,
      canSeedCollaborativeContent: collab.canSeedCollaborativeContent,
      canEdit: collab.canEdit,
      remoteEditor: collab.remoteEditor,
      takeOver: collab.takeOver,
      toggleCollaborationMode: collab.toggleCollaborationMode,
      updateEntity,
      assignChannel,
      saveEntity,
      closeEntity,
      changeStatus,
      publishEntity,
      schedulePublish,
      restoreFromRecovery: recovery.restoreFromRecovery,
      discardRecovery: recovery.discardRecovery,
    }),
    [
      assignChannel,
      closeEntity,
      collab.canEdit,
      collab.canSeedCollaborativeContent,
      collab.collaborators,
      collab.isCollaborating,
      collab.isConnected,
      collab.provider,
      collab.remoteEditor,
      collab.takeOver,
      collab.toggleCollaborationMode,
      collab.ydoc,
      entityId,
      hasLock,
      isLoading,
      isSaving,
      justSaved,
      changeStatus,
      publishEntity,
      schedulePublish,
      recovery.discardRecovery,
      recovery.hasRecoveryData,
      recovery.restoreFromRecovery,
      saveEntity,
      updateEntity,
      displayName,
      userColor,
      userId,
      workingEntity,
    ],
  );

  if (documentQuery.isError && !workingEntity) {
    return (
      <div role="alert" className="space-y-2 p-4">
        <p>{t('contentError.load')}</p>
        <Button variant="outline" onClick={() => void documentQuery.refetch()}>
          {t('contentError.retry')}
        </Button>
      </div>
    );
  }

  if (unsupported) {
    return <div role="alert">{t('contentError.newerVersion')}</div>;
  }

  if (fallback !== undefined && (isLoading || !workingEntity)) {
    return <>{fallback}</>;
  }

  return (
    <BlockEditorSessionContext.Provider value={value}>
      <PendingEditorContent.Provider value={registerFlush}>{children}</PendingEditorContent.Provider>
    </BlockEditorSessionContext.Provider>
  );
}
