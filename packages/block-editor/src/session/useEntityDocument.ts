/**
 * Server snapshot for one entity session (React Query).
 */

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { useBlockEditorConfig, useEntityAdapter } from '../host/BlockEditorRootContext';
import {
  entityDocumentQueryOptions,
  type EntityDocumentSnapshot,
} from './entityDocumentQuery';
import { applyPackMigrations, documentToEditorEntity } from './mapEntityDocument';

export type { EntityDocumentSnapshot };

export interface UseEntityDocumentOptions {
  entityId: string | undefined;
  workspaceId: string | undefined;
  /** Host-provided seed when ids match — avoids a duplicate fetch. */
  initialEntity?: unknown | null;
  /** Skip window-focus refetch while the local editor is dirty. */
  isDirty?: boolean;
  enabled?: boolean;
}

export function useEntityDocument({
  entityId,
  workspaceId,
  initialEntity,
  isDirty = false,
  enabled = true,
}: UseEntityDocumentOptions) {
  const adapter = useEntityAdapter();
  const { extensionPacks } = useBlockEditorConfig();
  const queryClient = useQueryClient();
  const options = entityDocumentQueryOptions(adapter, workspaceId, entityId);
  const { queryKey } = options;

  let initialData: EntityDocumentSnapshot | undefined;
  if (initialEntity != null && entityId) {
    try {
      const doc = adapter.toDocument(initialEntity);
      if (doc.id === entityId) {
        initialData = { raw: initialEntity, editor: documentToEditorEntity(doc) };
      }
    } catch {
      initialData = undefined;
    }
  }

  // The cache keeps the core-migrated copy (hosts share it); pack migrations follow this session's packs.
  const selectMigrated = useCallback(
    (snapshot: EntityDocumentSnapshot): EntityDocumentSnapshot => {
      const editor = applyPackMigrations(snapshot.editor, extensionPacks);
      return editor === snapshot.editor ? snapshot : { ...snapshot, editor };
    },
    [extensionPacks],
  );

  const query = useQuery({
    ...options,
    enabled: Boolean(enabled && options.enabled),
    initialData,
    refetchOnWindowFocus: !isDirty,
    select: selectMigrated,
  });

  const patchCache = useCallback(
    (patch: (current: EntityDocumentSnapshot) => EntityDocumentSnapshot) => {
      queryClient.setQueryData<EntityDocumentSnapshot>(queryKey, (current) => {
        if (!current) return current;
        return patch(current);
      });
    },
    [queryClient, queryKey],
  );

  const invalidate = useCallback(
    () => queryClient.invalidateQueries({ queryKey }),
    [queryClient, queryKey],
  );

  return {
    ...query,
    snapshot: query.data,
    rawEntity: query.data?.raw ?? null,
    serverEntity: query.data?.editor ?? null,
    patchCache,
    invalidate,
    queryKey,
  };
}
