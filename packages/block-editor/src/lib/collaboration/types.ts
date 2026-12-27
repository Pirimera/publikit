/**
 * Types for collaborative editing functionality
 */

export type CollaborationMode = 'locked' | 'collaborative';

/** Presence colour when the host backend gives none (painted inline by the caret, not a theme surface). */
export const FALLBACK_PRESENCE_COLOR = '#888888';

export interface Collaborator {
  id: string;
  profileId: string;
  name: string;
  avatarUrl?: string;
  cursorColor: string;
  lastSeenAt: Date;
}
