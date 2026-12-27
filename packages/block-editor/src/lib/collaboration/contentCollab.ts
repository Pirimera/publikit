/**
 * TipTap / Yjs bindings for collaborative editing.
 *
 * The TipTap `Collaboration` extension owns the shared `Y.XmlFragment` and its
 * own history, so this binding is deliberately pass-through: no seeding, no
 * materialization, no provider-side `UndoManager`.
 */

import type { EditorCollabPeer, EditorYjsBinding } from '../../types/editor-services';
import type { Collaborator } from './types';

/** Fragment name used by `@tiptap/extension-collaboration`. */
export const TIPTAP_FRAGMENT = 'default';

/** Y.Map key recording that TipTap (or a prior peer) already seeded the fragment. */
export const TIPTAP_SEED_MARKER = 'seededAt';

export const contentYjsBinding: EditorYjsBinding<null> = {
  root: TIPTAP_FRAGMENT,
  origin: 'entity-tiptap',
  seed: () => {
    // TipTap seeds the fragment from the editor's initial content.
  },
  isSeeded: (doc) => {
    if (doc.getXmlFragment(TIPTAP_FRAGMENT).length > 0) return true;
    const meta = doc.getMap('block-editor-meta');
    return typeof meta.get(TIPTAP_SEED_MARKER) === 'string';
  },
  read: () => null,
  ownsUndo: false,
};

/** Persist a seed marker so reconnecting authorities do not re-seed. */
export function markTipTapFragmentSeeded(doc: import('yjs').Doc): void {
  const meta = doc.getMap('block-editor-meta');
  if (typeof meta.get(TIPTAP_SEED_MARKER) === 'string') return;
  doc.transact(() => {
    meta.set(TIPTAP_SEED_MARKER, new Date().toISOString());
  }, 'block-editor-seed');
}

export function collaboratorFromPeer(peer: EditorCollabPeer): Collaborator {
  return {
    id: peer.clientId,
    profileId: peer.userId,
    name: peer.userName,
    avatarUrl: peer.avatarUrl ?? undefined,
    cursorColor: peer.color,
    lastSeenAt: new Date(peer.leaseAt),
  };
}
