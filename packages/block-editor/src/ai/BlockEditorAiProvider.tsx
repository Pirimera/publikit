import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useEditorI18n } from '../i18n/useEditorI18n';
import { toast } from '@publikit/ui/toast';
import {
  useEditorCurrentWorkspace,
  useEditorFeature,
  useEditorServices,
} from '../host/BlockEditorRootContext';
import type { BlockEditorAiTextActionMode } from '../types/editor-services';
import { isLongTextInput } from './lib/aiTextDiff';
import { BlockEditorAiTextPreviewDialog } from './ui/BlockEditorAiTextPreviewDialog';
import { noopAiService } from './noopAiService';
import {
  BlockEditorAiContext,
  type BlockEditorAiContextValue,
  type BlockEditorAiDisabledReason,
  type BlockEditorAiTextPreviewState,
  type RunTextActionOptions,
} from './BlockEditorAiContext';

type AbortSlot = 'text' | 'vision' | 'tool';

export function BlockEditorAiProvider({ children }: { children: ReactNode }) {
  const { t } = useEditorI18n();
  const workspace = useEditorCurrentWorkspace();
  const workspaceId = workspace?.id;
  const enableAI = useEditorFeature('enableAI');
  const { ai: hostAi } = useEditorServices();
  const ai = hostAi ?? noopAiService;
  const actions = ai.useActions();
  const { data: capabilities } = ai.useCapabilities(workspaceId);
  const [textPreview, setTextPreview] = useState<BlockEditorAiTextPreviewState | null>(null);
  const [collaborationActive, setCollaborationActive] = useState(false);
  /** Separate abort controllers so text / vision / SEO do not cancel each other. */
  // One in-flight request per slot; a new request aborts the previous one.
  const abortControllersRef = useRef<Record<AbortSlot, AbortController | null>>({
    text: null,
    vision: null,
    tool: null,
  });

  const beginAbortableRequest = useCallback((slot: AbortSlot) => {
    const controllers = abortControllersRef.current;
    controllers[slot]?.abort();
    const controller = new AbortController();
    controllers[slot] = controller;
    return controller.signal;
  }, []);

  const isAbortError = useCallback((error: unknown) => {
    return (
      (error instanceof DOMException && error.name === 'AbortError') ||
      (error instanceof Error && error.name === 'AbortError')
    );
  }, []);

  useEffect(() => {
    // The slot map is mutated in place, so on unmount it holds the live controllers.
    const controllers = abortControllersRef.current;
    return () => {
      controllers.text?.abort();
      controllers.vision?.abort();
      controllers.tool?.abort();
    };
  }, []);

  const locale = capabilities?.defaultLocale || 'en';
  const configured = capabilities?.configured === true;
  const textFeatureEnabled = capabilities?.text === true;
  const visionFeatureEnabled = capabilities?.vision === true;

  const aiDisabledReason = useMemo((): BlockEditorAiDisabledReason => {
    if (!enableAI) {
      return 'app_feature';
    }
    if (!configured) {
      return 'sync';
    }
    if (!textFeatureEnabled) {
      return 'text_feature';
    }
    return null;
  }, [configured, enableAI, textFeatureEnabled]);

  const aiTextEnabled = aiDisabledReason === null;
  const aiVisionEnabled = aiTextEnabled && visionFeatureEnabled;
  const aiReady = aiTextEnabled;

  /** Returns the AI scope id when text AI can run, otherwise toasts the reason and returns null. */
  const ensureAiReady = useCallback((): string | null => {
    if (!workspaceId) {
      toast.error(t('ai.errors.workspaceRequired'));
      return null;
    }
    if (!enableAI) {
      toast.error(t('ai.errors.appFeatureDisabled'));
      return null;
    }
    if (!configured) {
      toast.error(t('ai.errors.notEnabled'));
      return null;
    }
    if (!textFeatureEnabled) {
      toast.error(t('ai.errors.textFeatureDisabled'));
      return null;
    }
    return workspaceId;
  }, [configured, enableAI, t, textFeatureEnabled, workspaceId]);

  const warnLongText = useCallback(
    (text: string) => {
      if (isLongTextInput(text)) {
        toast(t('ai.warnings.longText'));
      }
    },
    [t],
  );

  const submitTrainingFeedback = useCallback(
    async (payload: {
      action: BlockEditorAiTextActionMode;
      input: string;
      modelOutput: string;
      humanCorrection: string;
      locale: string;
      rating?: number;
    }) => {
      if (!workspaceId || !aiTextEnabled || !actions.submitFeedback) {
        return;
      }
      try {
        await actions.submitFeedback({
          scopeId: workspaceId,
          ...payload,
        });
      } catch {
        // Feedback must not block the editor flow.
      }
    },
    [actions, aiTextEnabled, workspaceId],
  );

  const fetchTextAction = useCallback(
    async (mode: BlockEditorAiTextActionMode, text: string, options?: RunTextActionOptions) => {
      const scopeId = ensureAiReady();
      if (!scopeId) {
        return null;
      }

      const trimmed = text.trim();
      if (!trimmed) {
        toast.error(t('ai.errors.noTextTarget'));
        return null;
      }

      warnLongText(trimmed);

      const requestLocale =
        mode === 'translate' ? (options?.targetLocale ?? 'en') : (options?.locale ?? locale);

      try {
        const signal = beginAbortableRequest('text');
        return await actions.runTextAction({
          scopeId,
          mode,
          text: trimmed,
          locale: requestLocale,
          targetLocale: options?.targetLocale,
          signal,
        });
      } catch (error) {
        if (isAbortError(error)) {
          return null;
        }
        toast.error(t('ai.errors.requestFailed'));
        return null;
      }
    },
    [
      beginAbortableRequest,
      actions,
      ensureAiReady,
      isAbortError,
      locale,
      t,
      warnLongText,
    ],
  );

  const fetchSummarize = useCallback(
    async (text: string, options?: { locale?: string }) => {
      const scopeId = ensureAiReady();
      if (!scopeId) {
        return null;
      }

      const trimmed = text.trim();
      if (!trimmed) {
        toast.error(t('ai.errors.noTextTarget'));
        return null;
      }

      warnLongText(trimmed);

      try {
        const signal = beginAbortableRequest('text');
        return await actions.summarize({
          scopeId,
          text: trimmed,
          locale: options?.locale ?? locale,
          signal,
        });
      } catch (error) {
        if (isAbortError(error)) {
          return null;
        }
        toast.error(t('ai.errors.requestFailed'));
        return null;
      }
    },
    [
      beginAbortableRequest,
      actions,
      ensureAiReady,
      isAbortError,
      locale,
      t,
      warnLongText,
    ],
  );

  const fetchGenerateTitle = useCallback(
    async (contentContext: string, options?: { currentTitle?: string; locale?: string }) => {
      const scopeId = ensureAiReady();
      if (!scopeId) {
        return null;
      }

      const trimmedContent = contentContext.trim();
      if (!trimmedContent) {
        toast.error(t('ai.title.noContent'));
        return null;
      }

      warnLongText(trimmedContent);

      try {
        const signal = beginAbortableRequest('text');
        return await actions.generateTitle({
          scopeId,
          content: trimmedContent,
          locale: options?.locale ?? locale,
          currentTitle: options?.currentTitle,
          signal,
        });
      } catch (error) {
        if (isAbortError(error)) {
          return null;
        }
        toast.error(t('ai.title.generateFailed'));
        return null;
      }
    },
    [actions, beginAbortableRequest, ensureAiReady, isAbortError, locale, t, warnLongText],
  );

  const openTextPreview = useCallback((preview: BlockEditorAiTextPreviewState) => {
    setTextPreview(preview);
  }, []);

  const rejectTextPreview = useCallback(() => {
    setTextPreview(null);
  }, []);

  const acceptTextPreview = useCallback(() => {
    if (!textPreview) {
      return;
    }

    const { mode, original, proposed, onAccept } = textPreview;

    if (mode !== 'summarize' && mode !== 'translate' && mode !== 'generate_title') {
      void submitTrainingFeedback({
        action: mode as BlockEditorAiTextActionMode,
        input: original,
        modelOutput: proposed,
        humanCorrection: proposed,
        locale,
        rating: 1,
      });
    }

    onAccept();

    const successKey =
      mode === 'summarize'
        ? 'ai.success.summarize'
        : mode === 'generate_title'
          ? 'ai.success.generate_title'
          : `ai.success.${mode}`;
    toast.success(t(successKey));
    setTextPreview(null);
  }, [locale, submitTrainingFeedback, t, textPreview]);

  const analyzeImage = useCallback(
    async (imageUrl: string) => {
      if (!workspaceId) {
        toast.error(t('ai.errors.workspaceRequired'));
        return null;
      }
      if (!aiVisionEnabled) {
        toast.error(t('ai.errors.notEnabled'));
        return null;
      }

      const trimmed = imageUrl.trim();
      if (!trimmed) {
        toast.error(t('ai.errors.noImage'));
        return null;
      }

      try {
        const signal = beginAbortableRequest('vision');
        const analysis = await actions.analyzeImage({
          scopeId: workspaceId,
          imageUrl: trimmed,
          locale,
          signal,
        });

        if (analysis.moderationSafe === false) {
          toast.warning(t('ai.warnings.unsafeImage'));
        } else if (analysis.moderationSafe === null) {
          toast.warning(t('ai.warnings.moderationUnavailable'));
        } else if (analysis.partial) {
          toast.warning(t('ai.warnings.partialImageAnalysis'));
        }

        return analysis;
      } catch (error) {
        if (isAbortError(error)) {
          return null;
        }
        toast.error(t('ai.errors.requestFailed'));
        return null;
      }
    },
    [actions, beginAbortableRequest, aiVisionEnabled, isAbortError, locale, t, workspaceId],
  );

  const runTool = useMemo(() => {
    const runActionTool = actions.runTool;
    if (!aiTextEnabled || !workspaceId || !runActionTool) {
      return null;
    }
    return <TResult,>(tool: string, input: unknown): Promise<TResult> => {
      try {
        const signal = beginAbortableRequest('tool');
        return runActionTool<TResult>({
          scopeId: workspaceId,
          tool,
          input,
          locale,
          signal,
        });
      } catch (error) {
        return Promise.reject(error);
      }
    };
  }, [actions, beginAbortableRequest, aiTextEnabled, locale, workspaceId]);

  const value = useMemo<BlockEditorAiContextValue>(
    () => ({
      aiReady,
      aiTextEnabled,
      aiVisionEnabled,
      aiDisabledReason,
      collaborationActive,
      isPending: actions.isPending,
      locale,
      textPreview,
      setCollaborationActive,
      fetchTextAction,
      fetchSummarize,
      fetchGenerateTitle,
      openTextPreview,
      acceptTextPreview,
      rejectTextPreview,
      analyzeImage,
      runTool,
    }),
    [
      acceptTextPreview,
      analyzeImage,
      aiDisabledReason,
      aiReady,
      aiTextEnabled,
      aiVisionEnabled,
      collaborationActive,
      fetchGenerateTitle,
      fetchSummarize,
      fetchTextAction,
      runTool,
      locale,
      openTextPreview,
      actions.isPending,
      rejectTextPreview,
      textPreview,
    ],
  );
  return (
    <BlockEditorAiContext.Provider value={value}>
      {children}
      <BlockEditorAiTextPreviewDialog />
    </BlockEditorAiContext.Provider>
  );
}
