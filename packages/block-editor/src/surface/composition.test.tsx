/**
 * Composition API — hosts may mount any BlockEditor* part tree.
 * TipTap is mocked; session/composer wiring is real.
 */

import { beforeAll, describe, expect, it, vi } from 'bun:test';
import { fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

beforeAll(() => {
  // jsdom lacks Web Animations API used by @publikit/ui ScrollArea
  if (!Element.prototype.getAnimations) {
    Element.prototype.getAnimations = () => [];
  }
});

vi.mock('../lib/collaboration', () => ({
  useCollaboration: () => ({
    collaborationMode: 'locked',
    isCollaborating: false,
    isConnected: false,
    isLoading: false,
    collaborators: [],
    error: null,
    ydoc: null,
    provider: null,
    isSyncAuthority: false,
    isPresenceReady: false,
    canSeedCollaborativeContent: false,
    canEdit: true,
    remoteEditor: null,
    takeOver: vi.fn(),
    enableCollaboration: vi.fn(),
    disableCollaboration: vi.fn(),
    toggleCollaborationMode: vi.fn(),
  }),
}));

vi.mock('../editor/TipTapEditor', () => ({
  TipTapEditor: () => <div data-testid="tiptap-surface" />,
}));

vi.mock('../ai/ui/BlockEditorAiTextActionsMenu', () => ({
  BlockEditorAiTextActionsMenu: () => null,
}));

vi.mock('../ai/ui/BlockEditorAiTitleToolbar', () => ({
  BlockEditorAiTitleToolbar: () => null,
}));

vi.mock('../ai/ui/BlockEditorAiTextPreviewDialog', () => ({
  BlockEditorAiTextPreviewDialog: () => null,
}));

vi.mock('@publikit/ui/toast', () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn(), warning: vi.fn() }),
}));

import { BlockEditorRoot } from '../host/BlockEditorRoot';
import { BlockEditorSession } from '../session';
import type { EntityAdapter, EntityDocument } from '../types/entity-adapter';
import type { EditorOptionalComponents } from '../types/config-provider';
import type { BlockEditorAiService } from '../types/editor-services';
import { BlockEditorComposer } from './composer/BlockEditorComposer';
import { useBlockEditorComposer } from './composer/BlockEditorComposerContext';
import { BlockEditorContent } from './parts/BlockEditorContent';
import { BlockEditorFooter } from './parts/BlockEditorFooter';
import { BlockEditorHeader } from './parts/BlockEditorHeader';
import { BlockEditorHeaderProofread } from './parts/BlockEditorHeaderProofread';
import { BlockEditorSidebar } from './parts/BlockEditorSidebar';
import { BlockEditorTitle } from './parts/BlockEditorTitle';

const ENTITY_ID = 'entity-1';

const testAiService: BlockEditorAiService = {
  useCapabilities: () => ({
    data: { configured: true, text: true, vision: true, defaultLocale: 'en' },
  }),
  useActions: () => ({
    isPending: false,
    runTextAction: vi.fn(),
    summarize: vi.fn(),
    generateTitle: vi.fn(),
    analyzeImage: vi.fn(),
  }),
};

const testI18n = {
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'en', dir: () => 'ltr' },
  }),
};

function createAdapter(): EntityAdapter {
  return {
    entityType: 'test',
    collaborationEntityType: 'test',
    setCollaborationMode: vi.fn().mockResolvedValue(undefined),
    toDocument: (entity): EntityDocument => ({
      id: (entity as { id: string }).id,
      title: (entity as { title: string }).title,
      content: (entity as { content: Record<string, unknown> }).content,
      status: 'draft',
    }),
    fromDocument: (doc) => doc,
    fetch: vi.fn((id: string) =>
      Promise.resolve({
        id,
        title: 'Composition title',
        content: { type: 'doc', content: [] },
      }),
    ),
    create: vi.fn().mockResolvedValue(ENTITY_ID),
    update: vi.fn().mockResolvedValue({ updatedAt: '2026-10-12T00:00:00.000Z' }),
    delete: vi.fn().mockResolvedValue(undefined),
    lock: vi.fn().mockResolvedValue(true),
    unlock: vi.fn().mockResolvedValue(undefined),
  };
}

function CompositionHost({
  children,
  components,
}: {
  children: ReactNode;
  components?: EditorOptionalComponents;
}) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return (
    <QueryClientProvider client={client}>
      <BlockEditorRoot
        adapter={createAdapter()}
        navigation={{
          entityId: ENTITY_ID,
          navigate: vi.fn(),
          basePath: '/editor/test',
          closeFallbackPath: '/test',
        }}
        auth={{ user: { id: 'user-1', name: 'User' } }}
        workspace={{ currentWorkspace: { id: 'workspace-1' } }}
        services={{ ai: testAiService, i18n: testI18n }}
        components={components}
      >
        <BlockEditorSession entityId={ENTITY_ID} fallback={<div data-testid="session-loading" />}>
          <BlockEditorComposer>{children}</BlockEditorComposer>
        </BlockEditorSession>
      </BlockEditorRoot>
    </QueryClientProvider>
  );
}

async function renderComposition(ui: ReactNode, components?: EditorOptionalComponents) {
  const view = render(<CompositionHost components={components}>{ui}</CompositionHost>);
  await waitFor(() => {
    expect(screen.queryByTestId('session-loading')).not.toBeInTheDocument();
  });
  return view;
}

describe('BlockEditor composition', () => {
  it('renders content-only without header or sidebar', async () => {
    await renderComposition(<BlockEditorContent />);

    expect(screen.getByTestId('tiptap-surface')).toBeInTheDocument();
    expect(document.querySelector('[class*="editor-chrome"]')).toBeNull();
    expect(document.querySelector('[class*="editor-sidebar"]')).toBeNull();
  });

  it('renders header without sidebar when only header is mounted', async () => {
    await renderComposition(<BlockEditorHeader />);

    expect(document.querySelector('[class*="editor-chrome"]')).not.toBeNull();
    expect(document.querySelector('[class*="editor-sidebar"]')).toBeNull();
    expect(screen.queryByTestId('tiptap-surface')).not.toBeInTheDocument();
  });

  it('allows a custom sidebar-left layout', async () => {
    await renderComposition(
      <div data-testid="custom-layout" className="flex">
        <BlockEditorSidebar />
        <div className="flex min-h-0 flex-1 flex-col">
          <BlockEditorTitle />
          <BlockEditorContent />
          <BlockEditorFooter />
        </div>
      </div>,
    );

    const layout = screen.getByTestId('custom-layout');
    const children = Array.from(layout.children);
    expect(children).toHaveLength(2);
    expect(children[0].className).toContain('editor-sidebar');
    expect(screen.getByTestId('tiptap-surface')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('chrome.titlePlaceholder')).toBeInTheDocument();
    expect(document.querySelector('[class*="editor-chrome"]')).toBeNull();
  });

  it('opens the host proofread panel from the header action and keeps it mounted', async () => {
    await renderComposition(
      <>
        <BlockEditorHeaderProofread />
        <BlockEditorSidebar />
      </>,
      { ProofreadPanel: ({ entityId }) => <p>panel for {entityId}</p> },
    );
    expect(screen.getByText(`panel for ${ENTITY_ID}`)).not.toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: 'sidebar.proofread' }));
    expect(screen.getByRole('tab', { name: 'sidebar.proofread' })).toHaveAttribute('aria-selected', 'true');

    fireEvent.click(screen.getByRole('tab', { name: 'sidebar.outline' }));
    expect(screen.getByRole('tab', { name: 'sidebar.outline' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText(`panel for ${ENTITY_ID}`)).toBeInTheDocument();
  });

  it('has no proofread tab when the host injects no panel', async () => {
    await renderComposition(<BlockEditorSidebar defaultTab="proofread" />);
    expect(screen.queryByRole('tab', { name: 'sidebar.proofread' })).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'sidebar.properties' })).toHaveAttribute('aria-selected', 'true');
  });

  it('throws when a part is used outside BlockEditorComposer', () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });

    expect(() =>
      renderHook(() => useBlockEditorComposer(), {
        wrapper: ({ children }) => (
          <QueryClientProvider client={client}>
            <BlockEditorRoot
              adapter={createAdapter()}
              navigation={{
                entityId: ENTITY_ID,
                navigate: vi.fn(),
                basePath: '/editor/test',
                closeFallbackPath: '/test',
              }}
              auth={{ user: { id: 'user-1' } }}
              workspace={{ currentWorkspace: { id: 'workspace-1' } }}
              services={{ ai: testAiService, i18n: testI18n }}
            >
              {children}
            </BlockEditorRoot>
          </QueryClientProvider>
        ),
      }),
    ).toThrow(/useBlockEditorComposer must be used within BlockEditorComposer/);
  });
});
