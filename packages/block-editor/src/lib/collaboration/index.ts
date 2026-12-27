/**
 * Collaborative editing bindings for the block editor.
 * Transport/presence/CRDT come from host `services.collaboration`.
 */

export {
  collaboratorFromPeer,
  contentYjsBinding,
  markTipTapFragmentSeeded,
  TIPTAP_FRAGMENT,
  TIPTAP_SEED_MARKER,
} from './contentCollab';
export {
  useCollaboration,
  type CollaborationHookResult,
  type UseCollaborationOptions,
} from './useCollaboration';
export { noopCollabBackend } from './noopCollabBackend';
export type { CollaborationMode, Collaborator } from './types';
