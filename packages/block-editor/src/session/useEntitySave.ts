/**
 * Serialized entity writes via React Query mutation scope.
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEditorI18n } from '../i18n/useEditorI18n';
import { toast } from '@publikit/ui/toast';
import {
  useBlockEditorConfig,
  useEntityAdapter,
  useEditorCurrentWorkspace,
  useEditorServices,
} from '../host/BlockEditorRootContext';
import {
  isEntityUpdateConflict,
  isEntityUpdateLockBusy,
} from '../lib/entityUpdateConflict';
import { CURRENT_SCHEMA_VERSION } from '../lib/contentSchema';
import type { EditorEntity } from '../types';
import type { MetadataWriteStatus } from '../types/config-provider';
import { entityQueryKeys } from './entityQueryKeys';
import { editorEntityToDocumentUpdate } from './mapEntityDocument';
import type { EntityDocumentSnapshot } from './useEntityDocument';

/** Outcome of a queued field write (channel, schedule, publish). */
export type QueuedWriteResult<T> =
  | { status: 'saved'; result: T | void }
  | { status: Exclude<MetadataWriteStatus, 'saved'> };

/** What a body save hands back to the session. */
export interface BodySynced {
  version: string;
  updatedAt?: string;
}

export interface UseEntitySaveOptions {
  entityId: string | undefined;
  /** Raw adapter row for metadata merge (from query cache). */
  getRawEntity: () => unknown | null;
  /**
   * The body version the next body save must expect, read when the save runs (not
   * when it was scheduled): saves are serialized, and an earlier one may have moved it.
   */
  getExpectedVersion: () => string | undefined;
  onSynced?: (entity: EditorEntity, synced: BodySynced) => void;
  /** A body save was rejected for a stale version; the session reloads the server copy. */
  onConflict?: () => void;
}

export function useEntitySave({
  entityId,
  getRawEntity,
  getExpectedVersion,
  onSynced,
  onConflict,
}: UseEntitySaveOptions) {
  const { t } = useEditorI18n();
  const adapter = useEntityAdapter();
  const workspace = useEditorCurrentWorkspace();
  const { realtime } = useEditorServices();
  const { extensionPacks } = useBlockEditorConfig();
  const queryClient = useQueryClient();
  const workspaceId = workspace?.id;

  // Body saves and field writes share one scope, so they run one at a time in order.
  const scope = { id: JSON.stringify(['block-editor-save', adapter.entityType, workspaceId, entityId]) };

  const mutation = useMutation({
    mutationKey: ['block-editor', 'save', adapter.entityType, entityId],
    scope,
    mutationFn: async (
      editorEntity: EditorEntity,
    ): Promise<{ synced: BodySynced; entity: EditorEntity }> => {
      if (!workspaceId || !entityId || entityId !== editorEntity.id) {
        throw new Error('Missing workspace or entity id');
      }

      let existingMeta: Record<string, unknown> | undefined;
      const raw = getRawEntity();
      if (raw != null) {
        const rawDoc = adapter.toDocument(raw as never);
        if (rawDoc.id === editorEntity.id) {
          existingMeta = rawDoc.metadata ?? undefined;
        }
      }

      const update = editorEntityToDocumentUpdate(editorEntity, extensionPacks, existingMeta);
      if (update.ok === false) {
        toast.error(t('chrome.toasts.invalidContent'));
        throw new Error(update.error);
      }

      const entityUpdate = adapter.fromDocument({
        title: update.title,
        content: update.content,
        metadata: update.metadata,
      });

      const writeResult = await adapter.update(editorEntity.id, entityUpdate, {
        expectedVersion: getExpectedVersion(),
      });

      const version =
        writeResult && typeof writeResult === 'object' ? writeResult.version : undefined;
      if (!writeResult || !version) {
        toast.error(t('chrome.toasts.saveFailed'));
        throw new Error('adapter.update omitted version');
      }

      const broadcast = adapter.getViewUpdateBroadcast?.(editorEntity.id, workspaceId);
      if (broadcast && realtime) {
        try {
          await realtime.notifyViewUpdate(broadcast, editorEntity.id);
        } catch {
          // Non-fatal: peers may refresh on next focus.
        }
      }

      return { synced: { version, updatedAt: writeResult.updatedAt }, entity: editorEntity };
    },
    onSuccess: ({ synced, entity }) => {
      if (!workspaceId || !entityId) return;
      const key = entityQueryKeys.document(adapter.entityType, workspaceId, entityId);
      queryClient.setQueryData<EntityDocumentSnapshot>(key, (current) => {
        if (!current) return current;
        return {
          ...current,
          editor: {
            ...current.editor,
            ...entity,
            // The save wrote the body at the current schema; pack migrations must not run on it again.
            storedSchemaVersion: CURRENT_SCHEMA_VERSION,
            version: synced.version,
            updatedAt: synced.updatedAt ?? current.editor.updatedAt,
          },
        };
      });
      onSynced?.(entity, synced);
    },
    onError: (error) => {
      if (isEntityUpdateConflict(error)) {
        onConflict?.();
        return;
      }
      if (isEntityUpdateLockBusy(error)) {
        toast.error(t('chrome.toasts.lockBusy'));
        return;
      }
      if (error instanceof Error && (error.message === 'write_barrier' || error.message.includes('invalid') || error.message.includes('omitted'))) {
        return;
      }
      toast.error(t('chrome.toasts.saveFailed'));
    },
  });

  const queuedMutation = useMutation({
    mutationKey: ['block-editor', 'queued-write', adapter.entityType, entityId],
    scope,
    mutationFn: async ({
      id,
      write,
    }: {
      id: string;
      write: () => Promise<unknown>;
    }): Promise<unknown> => {
      const result = await write();

      const broadcast = workspaceId ? adapter.getViewUpdateBroadcast?.(id, workspaceId) : undefined;
      if (broadcast && realtime) {
        try {
          await realtime.notifyViewUpdate(broadcast, id);
        } catch {
          // Non-fatal: peers may refresh on next focus.
        }
      }

      return result;
    },
  });

  return {
    save: (entity: EditorEntity) =>
      mutation.mutateAsync(entity).then(() => true).catch(() => false),
    /**
     * Runs a field write (channel, schedule, publish) in the same queue as body
     * saves, so it lands after any pending body save. Field writes never touch the
     * body version, so they cannot conflict.
     */
    queueWrite: <T,>(id: string, write: () => Promise<T | void>): Promise<QueuedWriteResult<T>> =>
      queuedMutation.mutateAsync({ id, write }).then(
        (result): QueuedWriteResult<T> => ({ status: 'saved', result: result as T | void }),
        (): QueuedWriteResult<T> => ({ status: 'failed' }),
      ),
    isSaving: mutation.isPending || queuedMutation.isPending,
  };
}
