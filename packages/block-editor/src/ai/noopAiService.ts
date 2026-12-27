import type { BlockEditorAiService } from '../types/editor-services';

const notConfigured = (): Promise<never> =>
  Promise.reject(new Error('Block editor AI service is not configured'));

/**
 * No-op AI service when the host omits `services.ai`.
 * Hooks are stable module-level functions (Rules of Hooks).
 */
function useCapabilities(_scopeId: string | undefined) {
  return {
    data: {
      configured: false,
      text: false,
      vision: false,
      defaultLocale: 'en',
    },
  };
}

function useActions() {
  return {
    isPending: false,
    runTextAction: notConfigured,
    summarize: notConfigured,
    generateTitle: notConfigured,
    analyzeImage: notConfigured,
  };
}

export const noopAiService: BlockEditorAiService = {
  useCapabilities,
  useActions,
};
