/**
 * React Query keys for a single editor session (one entity).
 */

export const entityQueryKeys = {
  all: ['block-editor'] as const,
  document: (entityType: string, workspaceId: string, id: string) =>
    [...entityQueryKeys.all, entityType, workspaceId, id] as const,
};
