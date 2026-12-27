/**
 * Private Realtime Broadcast → invalidate the entity query when not editing.
 */

import { useEffect } from 'react';
import { useEntityAdapter, useEditorServices } from '../host/BlockEditorRootContext';

export interface UseViewUpdateSubscriptionOptions {
  entityId: string | undefined;
  workspaceId: string | undefined;
  /** Skip while collaborative CRDT or while we hold the advisory lock / are dirty. */
  enabled: boolean;
  onRemoteUpdate: () => void;
}

export function useViewUpdateSubscription({
  entityId,
  workspaceId,
  enabled,
  onRemoteUpdate,
}: UseViewUpdateSubscriptionOptions) {
  const adapter = useEntityAdapter();
  const { realtime } = useEditorServices();

  useEffect(() => {
    if (!enabled || !entityId || !workspaceId || !realtime || !adapter.getViewUpdateBroadcast) {
      return;
    }

    const broadcast = adapter.getViewUpdateBroadcast(entityId, workspaceId);
    if (!broadcast) return;

    return realtime.subscribeViewUpdate(broadcast, onRemoteUpdate);
  }, [adapter, enabled, entityId, onRemoteUpdate, realtime, workspaceId]);
}
