/**
 * Collaborative editing for entity sessions via host `services.collaboration`.
 *
 * | Mode            | Lease      | CRDT | Writer                        |
 * |-----------------|------------|------|-------------------------------|
 * | `locked`        | enforced   | off  | lease holder, take-over UX    |
 * | `collaborative` | not used   | on   | Yjs merge; one autosave peer  |
 */

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type * as Y from 'yjs';
import { useEditorServices } from '../../host/BlockEditorRootContext';
import type {
  EditorAwarenessBridge,
  EditorAwarenessUser,
  EditorCollabTransport,
} from '../../types/editor-services';
import { collaboratorFromPeer, contentYjsBinding } from './contentCollab';
import { noopCollabBackend } from './noopCollabBackend';
import type { CollaborationMode, Collaborator } from './types';

export interface UseCollaborationOptions {
  entityId: string | undefined;
  userId: string | undefined;
  userName: string;
  userColor?: string;
  avatarUrl?: string | null;
  /** Collaboration mode read from the entity. */
  dbCollaborationMode?: CollaborationMode;
  enabled?: boolean;
  /** Registered collab entity type from the host adapter. */
  collabEntityType: string;
  /** Persist collaboration mode via the host adapter. */
  setCollaborationMode: (entityId: string, mode: CollaborationMode) => Promise<void>;
}

const getNullBridge = (): EditorAwarenessBridge | null => null;

interface AwarenessBridgeStore {
  subscribe(notify: () => void): () => void;
  getSnapshot(): EditorAwarenessBridge | null;
}

const IDLE_BRIDGE_STORE: AwarenessBridgeStore = {
  subscribe: () => () => undefined,
  getSnapshot: getNullBridge,
};

/**
 * Owns the live awareness bridge for one session. A bridge lives exactly as long
 * as React subscribes to its store (StrictMode re-subscribes with a fresh one);
 * identity changes go through `setUser`, never a new bridge.
 */
export class AwarenessBridgeHolder {
  private user: EditorAwarenessUser;
  private live: EditorAwarenessBridge | null = null;

  constructor(user: EditorAwarenessUser) {
    this.user = user;
  }

  setUser(user: EditorAwarenessUser): void {
    this.user = user;
    this.live?.setUser(user);
  }

  announce(): void {
    this.live?.announce();
  }

  store(create: ((user: EditorAwarenessUser) => EditorAwarenessBridge) | null): AwarenessBridgeStore {
    if (!create) return IDLE_BRIDGE_STORE;
    let current: EditorAwarenessBridge | null = null;
    return {
      subscribe: (notify) => {
        current = create(this.user);
        this.live = current;
        notify();
        return () => {
          if (this.live === current) this.live = null;
          current?.destroy();
          current = null;
        };
      },
      getSnapshot: () => current,
    };
  }
}

interface PendingMode {
  from: CollaborationMode;
  to: CollaborationMode;
}

export interface CollaborationHookResult {
  collaborationMode: CollaborationMode;
  isCollaborating: boolean;
  isConnected: boolean;
  isLoading: boolean;
  collaborators: Collaborator[];
  error: string | null;
  ydoc: Y.Doc | null;
  provider: EditorAwarenessBridge | null;
  canEdit: boolean;
  isPresenceReady: boolean;
  isSyncAuthority: boolean;
  canSeedCollaborativeContent: boolean;
  remoteEditor: Collaborator | null;
  takeOver: () => Promise<void>;
  enableCollaboration: () => Promise<void>;
  disableCollaboration: () => Promise<void>;
  toggleCollaborationMode: () => Promise<void>;
}

export function useCollaboration({
  entityId,
  userId,
  userName,
  userColor,
  avatarUrl,
  dbCollaborationMode = 'locked',
  enabled = true,
  collabEntityType,
  setCollaborationMode,
}: UseCollaborationOptions): CollaborationHookResult {
  const { collaboration: hostCollab } = useEditorServices();
  const collab = hostCollab ?? noopCollabBackend;

  const collabFeatureEnabled = collab.useEnabled();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingMode, setPendingMode] = useState<PendingMode | null>(null);

  const collaborationMode =
    pendingMode?.from === dbCollaborationMode ? pendingMode.to : dbCollaborationMode;
  const isCollaborating = collaborationMode === 'collaborative';
  const roomEnabled = Boolean(enabled && collabFeatureEnabled);

  const entity = useMemo(
    () => (entityId ? { type: collabEntityType, id: entityId } : null),
    [collabEntityType, entityId],
  );
  const color = userColor ?? collab.presenceColorFromId(userId ?? 'anonymous');
  const [bridgeHolder] = useState(() => new AwarenessBridgeHolder({ name: userName, color }));
  const identity = useMemo(
    () => ({ userId: userId ?? null, userName, avatarUrl: avatarUrl ?? undefined }),
    [avatarUrl, userId, userName],
  );
  const persistMode = setCollaborationMode;

  const handlePeerJoined = useCallback(() => {
    bridgeHolder.announce();
  }, [bridgeHolder]);

  const room = collab.useRoom({
    entity,
    identity,
    enabled: roomEnabled,
    enforceLease: !isCollaborating,
    onPeerJoined: handlePeerJoined,
  });

  const crdt = collab.useCrdt({
    entity,
    userId: userId ?? null,
    binding: contentYjsBinding,
    transport: room.transport,
    enabled: roomEnabled && isCollaborating,
    onRemoteDocument: () => {
      // TipTap observes the Y.Doc directly.
    },
  });

  const { doc } = crdt;
  const { transport, clientId } = room;

  useEffect(() => {
    bridgeHolder.setUser({ name: userName, color });
  }, [bridgeHolder, userName, color]);

  const bridgeStore = useMemo(
    () =>
      bridgeHolder.store(
        doc && transport
          ? (user) =>
              collab.createAwarenessBridge({
                doc,
                transport: transport as EditorCollabTransport,
                clientId,
                user,
              })
          : null,
      ),
    [bridgeHolder, clientId, collab, doc, transport],
  );
  const bridge = useSyncExternalStore(bridgeStore.subscribe, bridgeStore.getSnapshot, getNullBridge);

  const collaborators = useMemo(
    () => room.others.map((peer) => collaboratorFromPeer(peer)),
    [room.others],
  );

  const applyMode = useCallback(
    async (mode: CollaborationMode) => {
      if (!entityId) {
        setError('No entity ID provided');
        return;
      }
      setIsLoading(true);
      setError(null);
      try {
        await persistMode(entityId, mode);
        setPendingMode({ from: dbCollaborationMode, to: mode });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to change collaboration mode');
      } finally {
        setIsLoading(false);
      }
    },
    [dbCollaborationMode, entityId, persistMode],
  );

  const enableCollaboration = useCallback(() => applyMode('collaborative'), [applyMode]);
  const disableCollaboration = useCallback(() => applyMode('locked'), [applyMode]);
  const toggleCollaborationMode = useCallback(
    () => applyMode(isCollaborating ? 'locked' : 'collaborative'),
    [applyMode, isCollaborating],
  );

  const isConnected = room.isConnected && (!isCollaborating || crdt.isLive);
  const isPresenceReady = room.isPresenceReady && isConnected;
  const isSyncAuthority = room.isPrimary;
  const canSeedCollaborativeContent =
    isCollaborating && isPresenceReady && isSyncAuthority;

  const remoteEditor = room.remoteEditor
    ? collaboratorFromPeer(room.remoteEditor)
    : null;

  return {
    collaborationMode,
    isCollaborating,
    isConnected,
    isLoading,
    collaborators,
    error,
    ydoc: isCollaborating ? doc : null,
    provider: isCollaborating ? bridge : null,
    canEdit: room.canEdit,
    isPresenceReady,
    isSyncAuthority,
    canSeedCollaborativeContent,
    remoteEditor,
    takeOver: room.takeOver,
    enableCollaboration,
    disableCollaboration,
    toggleCollaborationMode,
  };
}
