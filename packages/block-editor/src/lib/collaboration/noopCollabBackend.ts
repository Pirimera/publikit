/**
 * No-op collaboration backend — used when the host omits `services.collaboration`.
 * Hooks are real hooks so Rules of Hooks stay valid when swapping backends.
 */

import { useMemo } from 'react';
import type {
  EditorAwarenessBridge,
  EditorAwarenessBridgeOptions,
  EditorCollabCrdtOptions,
  EditorCollabCrdtResult,
  EditorCollabRoomOptions,
  EditorCollabRoomResult,
  EditorCollaborationBackend,
} from '../../types/editor-services';
import { FALLBACK_PRESENCE_COLOR } from './types';

function useNoopEnabled(): boolean {
  return false;
}

function useNoopRoom(_options: EditorCollabRoomOptions): EditorCollabRoomResult {
  return useMemo(
    () => ({
      others: [],
      clientId: 'noop',
      canEdit: true,
      isPrimary: false,
      isPresenceReady: false,
      remoteEditor: null,
      isConnected: false,
      transport: null,
      takeOver: () => Promise.resolve(),
    }),
    [],
  );
}

function useNoopCrdt(_options: EditorCollabCrdtOptions): EditorCollabCrdtResult {
  return useMemo(
    () => ({
      isLive: false,
      doc: null,
    }),
    [],
  );
}

function createNoopAwarenessBridge(_options: EditorAwarenessBridgeOptions): EditorAwarenessBridge {
  return {
    awareness: null as unknown as EditorAwarenessBridge['awareness'],
    announce: () => undefined,
    setUser: () => undefined,
    destroy: () => undefined,
  };
}

export const noopCollabBackend: EditorCollaborationBackend = {
  useEnabled: useNoopEnabled,
  useRoom: useNoopRoom,
  useCrdt: useNoopCrdt,
  createAwarenessBridge: createNoopAwarenessBridge,
  presenceColorFromId: () => FALLBACK_PRESENCE_COLOR,
};
