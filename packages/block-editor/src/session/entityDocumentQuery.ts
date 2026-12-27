/**
 * Query definition for one entity document — shared by the session, create prefetch,
 * and hosts that read the same entity (one cache entry, one fetch).
 */

import { queryOptions } from '@tanstack/react-query';
import type { EntityAdapter } from '../types/entity-adapter';
import type { EditorEntity } from '../types';
import { entityQueryKeys } from './entityQueryKeys';
import { documentToEditorEntity } from './mapEntityDocument';

export interface EntityDocumentSnapshot<TEntity = unknown> {
  raw: TEntity;
  editor: EditorEntity;
}

export const ENTITY_DOCUMENT_STALE_TIME_MS = 30_000;

export function entityDocumentQueryOptions<TEntity>(
  adapter: EntityAdapter<TEntity>,
  workspaceId: string | undefined,
  entityId: string | undefined,
) {
  return queryOptions({
    queryKey:
      entityId && workspaceId
        ? entityQueryKeys.document(adapter.entityType, workspaceId, entityId)
        : ([...entityQueryKeys.all, 'idle'] as const),
    queryFn: async (): Promise<EntityDocumentSnapshot<TEntity>> => {
      if (!entityId || !workspaceId) {
        throw new Error('Missing entity or workspace');
      }
      const fetched = await adapter.fetch(entityId, workspaceId);
      if (!fetched) {
        throw new Error(`${adapter.entityType} not found`);
      }
      return { raw: fetched, editor: documentToEditorEntity(adapter.toDocument(fetched)) };
    },
    enabled: Boolean(entityId && workspaceId),
    staleTime: ENTITY_DOCUMENT_STALE_TIME_MS,
  });
}
