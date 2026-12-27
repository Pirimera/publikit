import { createContext, useContext } from 'react';
import type {
  BlockEditorAiTextActionMode,
  BlockEditorAiTextResult,
  BlockEditorAiVisionResult,
} from '../types/editor-services';

export type BlockEditorAiDisabledReason = 'app_feature' | 'sync' | 'text_feature' | null;
export type BlockEditorAiPreviewMode = BlockEditorAiTextActionMode | 'summarize' | 'generate_title';

export interface RunTextActionOptions {
  locale?: string;
  targetLocale?: string;
}

export type BlockEditorAiTextFetchResult = BlockEditorAiTextResult;

export interface BlockEditorAiTextPreviewState {
  mode: BlockEditorAiPreviewMode;
  original: string;
  proposed: string;
  durationMs?: number;
  inferenceMs?: number;
  source?: string;
  onAccept: () => void;
}

export interface BlockEditorAiContextValue {
  aiReady: boolean;
  aiTextEnabled: boolean;
  aiVisionEnabled: boolean;
  aiDisabledReason: BlockEditorAiDisabledReason;
  collaborationActive: boolean;
  isPending: boolean;
  locale: string;
  textPreview: BlockEditorAiTextPreviewState | null;
  setCollaborationActive: (active: boolean) => void;
  fetchTextAction: (
    mode: BlockEditorAiTextActionMode,
    text: string,
    options?: RunTextActionOptions,
  ) => Promise<BlockEditorAiTextResult | null>;
  fetchSummarize: (text: string, options?: { locale?: string }) => Promise<BlockEditorAiTextResult | null>;
  fetchGenerateTitle: (
    contentContext: string,
    options?: { currentTitle?: string; locale?: string },
  ) => Promise<BlockEditorAiTextResult | null>;
  openTextPreview: (preview: BlockEditorAiTextPreviewState) => void;
  acceptTextPreview: () => void;
  rejectTextPreview: () => void;
  analyzeImage: (imageUrl: string) => Promise<BlockEditorAiVisionResult | null>;
  runTool: (<TResult>(tool: string, input: unknown) => Promise<TResult>) | null;
}

export const BlockEditorAiContext = createContext<BlockEditorAiContextValue | null>(null);

export function useBlockEditorAi(): BlockEditorAiContextValue {
  const context = useContext(BlockEditorAiContext);
  if (!context) {
    throw new Error('useBlockEditorAi must be used within BlockEditorAiProvider');
  }
  return context;
}
