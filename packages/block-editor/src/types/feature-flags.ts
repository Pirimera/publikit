/**
 * Editor feature flags
 *
 * Toggle optional editor features (chrome slots, collaboration, AI…). Domain
 * TipTap packs are not flags: hosts pass them as `extensionPacks` bindings.
 * Hosts own their presets; the package only ships the defaults.
 */

export interface EditorFeatureFlags {
  /**
   * Media library integration (insert from the host `MediaPicker`)
   * @default true
   */
  enableMediaLibrary: boolean;

  /**
   * Real-time collaboration (Yjs)
   * @default true
   */
  enableCollaboration: boolean;

  /**
   * Workflow stage chrome in the header (`WorkflowStatus` slot)
   * @default true
   */
  enableWorkflow: boolean;

  /**
   * Assignee chrome in the header (`AssigneeSelect` slot)
   * @default true
   */
  enableAssignees: boolean;

  /**
   * Channel chrome in the sidebar (`ChannelSelector` slot)
   * @default true
   */
  enableChannels: boolean;

  /**
   * AI writing assistance
   * @default false
   */
  enableAI: boolean;

  /**
   * AI headline generation beside the title (uses the `headline` prompt)
   * @default true
   */
  enableHeadlineGeneration: boolean;

  /**
   * Collections side panel (`CollectionsPanel` slot)
   * @default true
   */
  enableCollections: boolean;

  /**
   * Text highlight mark in the floating toolbar / TipTap
   * @default true
   */
  enableHighlight: boolean;

  /**
   * Side-by-side multi-document editing
   * @default true
   */
  enableSplitView: boolean;
}

/** Defaults merged under the host's partial `flags`. */
export const DEFAULT_EDITOR_FEATURE_FLAGS: EditorFeatureFlags = {
  enableMediaLibrary: true,
  enableCollaboration: true,
  enableWorkflow: true,
  enableAssignees: true,
  enableChannels: true,
  enableAI: false,
  enableHeadlineGeneration: true,
  enableCollections: true,
  enableHighlight: true,
  enableSplitView: true,
};

/** Merge partial flags with the defaults. */
export function mergeEditorFeatureFlags(partial: Partial<EditorFeatureFlags>): EditorFeatureFlags {
  return {
    ...DEFAULT_EDITOR_FEATURE_FLAGS,
    ...partial,
  };
}
