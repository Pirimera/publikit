import { describe, expect, it, vi } from 'bun:test';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import type { BlockEditorAiService } from '../types/editor-services';

const { analyzeImage, runTool } = vi.hoisted(() => ({
  analyzeImage: vi.fn(),
  runTool: vi.fn().mockResolvedValue({ metaTitle: 'Generated title' }),
}));

const testAiService: BlockEditorAiService = {
  useCapabilities: () => ({
    data: {
      configured: true,
      text: true,
      vision: true,
      defaultLocale: 'en',
    },
  }),
  useActions: () => ({
    isPending: false,
    runTextAction: vi.fn(),
    summarize: vi.fn(),
    generateTitle: vi.fn(),
    analyzeImage,
    runTool,
  }),
};

const testI18nBridge = {
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'en', dir: () => 'ltr' },
  }),
};

vi.mock('./ui/BlockEditorAiTextPreviewDialog', () => ({
  BlockEditorAiTextPreviewDialog: () => null,
}));

vi.mock('@publikit/ui/toast', () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn(), warning: vi.fn() }),
}));

import { toast } from '@publikit/ui/toast';
import { BlockEditorRoot } from '../host/BlockEditorRoot';
import { useBlockEditorAi } from './BlockEditorAiContext';
import type { EditorFeatureFlags } from '../types/feature-flags';
import type { EntityAdapter } from '../types/entity-adapter';

const adapter: EntityAdapter = {
  entityType: 'test',
  collaborationEntityType: 'test',
  setCollaborationMode: () => Promise.resolve(),
  toDocument: () => ({ id: 'e1', title: '', content: {} }),
  fromDocument: () => ({}),
  fetch: () => Promise.resolve(null),
  create: () => Promise.resolve('e1'),
  update: () => Promise.resolve(),
  delete: () => Promise.resolve(),
};
const navigation = {
  navigate: vi.fn(),
  basePath: '/docs/page',
  closeFallbackPath: '/docs',
};
const auth = { user: { id: 'user-1' } };
const workspace = { currentWorkspace: { id: 'workspace-1' } };

function Wrapper({
  flags,
  children,
}: {
  flags: Partial<EditorFeatureFlags>;
  children: ReactNode;
}) {
  return (
    <BlockEditorRoot
      adapter={adapter}
      flags={flags}
      navigation={navigation}
      auth={auth}
      workspace={workspace}
      services={{ ai: testAiService, i18n: testI18nBridge }}
    >
      {children}
    </BlockEditorRoot>
  );
}

describe('BlockEditorRoot AI tools', () => {
  it.each([
    [null, 'moderationUnavailable'],
    [false, 'unsafeImage'],
    [true, 'partialImageAnalysis'],
  ] as const)('warns about %s moderation and preserves partial results', async (moderationSafe, warning) => {
    const analysis = { moderationSafe, partial: true, altText: 'Caption' };
    analyzeImage.mockResolvedValueOnce(analysis);
    const { result, unmount } = renderHook(() => useBlockEditorAi(), {
      wrapper: ({ children }) => <Wrapper flags={{ enableAI: true }}>{children}</Wrapper>,
    });
    await expect(result.current.analyzeImage('https://example.org/image.jpg')).resolves.toEqual(analysis);
    expect(toast.warning).toHaveBeenLastCalledWith(`ai.warnings.${warning}`);
    unmount();
  });

  it('forwards extension-contributed tools to the host service', async () => {
    const { result, unmount } = renderHook(() => useBlockEditorAi(), {
      wrapper: ({ children }) => (
        <Wrapper flags={{ enableAI: true }}>{children}</Wrapper>
      ),
    });

    expect(result.current.runTool).toBeTypeOf('function');

    await act(async () => {
      await result.current.runTool?.('example.documentTool', { text: 'Body text' });
    });

    expect(runTool).toHaveBeenCalledTimes(1);
    expect(runTool).toHaveBeenCalledWith(
      expect.objectContaining({
        scopeId: 'workspace-1',
        tool: 'example.documentTool',
        input: { text: 'Body text' },
      }),
    );
    unmount();
  });

  it('works with the optional chrome features off', () => {
    const chromeOff: Partial<EditorFeatureFlags> = {
      enableAI: true,
      enableWorkflow: false,
      enableAssignees: false,
      enableChannels: false,
      enableCollections: false,
      enableSplitView: false,
    };
    const { result, unmount } = renderHook(() => useBlockEditorAi(), {
      wrapper: ({ children }) => <Wrapper flags={chromeOff}>{children}</Wrapper>,
    });
    expect(result.current.runTool).toBeTypeOf('function');
    unmount();
  });
});
