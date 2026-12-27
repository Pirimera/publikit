/**
 * Create-entity mutation for the Journal host (auto-create / split "+").
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEditorI18n } from '../i18n/useEditorI18n';
import { toast } from '@publikit/ui/toast';
import {
  useEntityAdapter,
  useEditorCurrentWorkspace,
} from '../host/BlockEditorRootContext';
import { entityDocumentQueryOptions } from './entityDocumentQuery';

export function useCreateEntity() {
  const { t } = useEditorI18n();
  const adapter = useEntityAdapter();
  const queryClient = useQueryClient();
  const workspace = useEditorCurrentWorkspace();
  const workspaceId = workspace?.id;

  const mutation = useMutation({
    mutationFn: (title: string): Promise<string> => {
      if (!workspaceId) {
        throw new Error('no-workspace');
      }
      const entityData = adapter.fromDocument({
        title,
        content: { type: 'doc', content: [{ type: 'paragraph' }] },
      });
      return adapter.create(workspaceId, entityData);
    },
    onSuccess: (newId) => {
      // Start the document fetch before navigation; the new session joins this in-flight query.
      void queryClient.prefetchQuery(entityDocumentQueryOptions(adapter, workspaceId, newId));
      toast.success(t('chrome.toasts.created', { entity: adapter.entityType }));
    },
    onError: (error) => {
      if (error instanceof Error && error.message === 'no-workspace') {
        toast.error(t('chrome.toasts.noWorkspace'));
        return;
      }
      toast.error(t('chrome.toasts.createFailed', { entity: adapter.entityType }));
    },
  });

  return {
    createEntity: (title: string) =>
      mutation.mutateAsync(title).catch(() => null as string | null),
    isCreating: mutation.isPending,
  };
}
