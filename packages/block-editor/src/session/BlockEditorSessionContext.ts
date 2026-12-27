import { createContext, useContext } from 'react';
import type { useCollaboration } from '../lib/collaboration';
import type { Collaborator, ContentStatus, EditorEntity } from '../types';
import type { MetadataWriteStatus } from '../types/config-provider';

export interface BlockEditorSessionValue {
  entityId: string | undefined;
  entity: EditorEntity | null;
  isLoading: boolean;
  hasRecoveryData: boolean;
  isSaving: boolean;
  justSaved: boolean;
  hasLock: boolean;
  userId: string | undefined;
  currentUser: { name: string; color: string };
  // Collaboration
  isCollaborating: boolean;
  collaborationConnected: boolean;
  collaborators: Collaborator[];
  ydoc: ReturnType<typeof useCollaboration>['ydoc'];
  provider: ReturnType<typeof useCollaboration>['provider'];
  canSeedCollaborativeContent: boolean;
  canEdit: boolean;
  remoteEditor: Collaborator | null;
  takeOver: () => Promise<void>;
  toggleCollaborationMode: () => Promise<void>;
  // Actions
  updateEntity: (updates: Partial<EditorEntity>) => void;
  /** Set or clear (null) the channel, queued behind autosave. */
  assignChannel: (channelId: string | null) => Promise<MetadataWriteStatus>;
  saveEntity: () => Promise<void>;
  closeEntity: () => Promise<void>;
  changeStatus: (status: ContentStatus) => void;
  publishEntity: () => Promise<void>;
  schedulePublish: (date: Date) => Promise<void>;
  restoreFromRecovery: () => void;
  discardRecovery: () => void;
}

export const BlockEditorSessionContext = createContext<BlockEditorSessionValue | null>(null);

export function useBlockEditorSession(): BlockEditorSessionValue {
  const ctx = useContext(BlockEditorSessionContext);
  if (!ctx) {
    throw new Error('useBlockEditorSession must be used within BlockEditorSession');
  }
  return ctx;
}
