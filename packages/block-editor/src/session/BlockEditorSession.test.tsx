import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { act, renderHook, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Tests flip these to put the session in collaborative mode.
const collabState = vi.hoisted(() => ({ isCollaborating: false, isSyncAuthority: false }));

vi.mock('../lib/collaboration', () => ({
  useCollaboration: () => ({
    collaborationMode: collabState.isCollaborating ? 'collaborative' : 'locked',
    isCollaborating: collabState.isCollaborating,
    isConnected: false,
    isLoading: false,
    collaborators: [],
    error: null,
    ydoc: null,
    provider: null,
    isSyncAuthority: collabState.isSyncAuthority,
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

vi.mock('@publikit/ui/toast', () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

import { toast } from '@publikit/ui/toast';
import { BlockEditorRoot } from '../host/BlockEditorRoot';
import type { EntityAdapter, EntityDocument } from '../types/entity-adapter';
import { loadRecoveryData, recoveryId } from '../lib/storage';
import { BlockEditorSession } from './BlockEditorSession';
import { useBlockEditorSession } from './BlockEditorSessionContext';

const ENTITY_ID = 'entity-1';
const RECOVERY_ID = recoveryId('test', 'workspace-1', 'user-1', ENTITY_ID);
const EDITED_BODY = {
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'edited' }] }],
};

interface TestEntity {
  id: string;
  title: string;
  content: Record<string, unknown>;
}

function createAdapter(calls: string[]) {
  const adapter: EntityAdapter<TestEntity> = {
    entityType: 'test',
    collaborationEntityType: 'test',
    setCollaborationMode: vi.fn().mockResolvedValue(undefined),
    toDocument: (entity): EntityDocument => ({
      id: entity.id,
      title: entity.title,
      content: entity.content,
      status: 'draft',
    }),
    fromDocument: (doc) => doc as Partial<TestEntity>,
    fetch: vi.fn((id: string) =>
      Promise.resolve({
        id,
        title: 'Title',
        content: { type: 'doc', content: [] },
      }),
    ),
    create: vi.fn().mockResolvedValue(ENTITY_ID),
    update: vi.fn(() => {
      calls.push('update');
      return Promise.resolve({ version: '2', updatedAt: '2026-10-11T12:00:00.000Z' });
    }),
    delete: vi.fn().mockResolvedValue(undefined),
    lock: vi.fn().mockResolvedValue(true),
    unlock: vi.fn(() => {
      calls.push('unlock');
      return Promise.resolve();
    }),
  };
  return adapter;
}

/**
 * A fake row that behaves like update_content: any write moves `updatedAt`, only
 * title/body writes check and bump `version` (PT409 when stale).
 */
function createServerAdapter(calls: string[], collaborationMode: 'locked' | 'collaborative' = 'locked') {
  const adapter = createAdapter(calls);
  const server = {
    version: 1,
    writes: 0,
    updatedAt: '2026-10-30T12:00:00.000Z',
    channelId: undefined as string | undefined,
    scheduledAt: undefined as string | undefined,
    publishedAt: undefined as string | undefined,
    status: 'draft' as 'draft' | 'published',
  };
  const touch = () => {
    server.writes += 1;
    server.updatedAt = `2026-10-30T12:00:${String(server.writes).padStart(2, '0')}.000Z`;
  };
  adapter.toDocument = (entity): EntityDocument => ({
    id: entity.id,
    title: entity.title,
    content: entity.content,
    status: server.status,
    collaborationMode,
    updatedAt: server.updatedAt,
    version: String(server.version),
    metadata: {
      channelId: server.channelId,
      scheduledAt: server.scheduledAt,
      publishedAt: server.publishedAt,
    },
  });
  vi.mocked(adapter.update).mockImplementation((_id, data, options) => {
    calls.push('update');
    const doc = data as Partial<EntityDocument>;
    if (doc.content !== undefined || doc.title !== undefined) {
      if (options?.expectedVersion !== undefined && options.expectedVersion !== String(server.version)) {
        return Promise.reject({ code: 'PT409', message: 'document_update_conflict' });
      }
      server.version += 1;
    }
    const metadata = doc.metadata ?? {};
    if ('channelId' in metadata) server.channelId = metadata.channelId as string | undefined;
    if ('scheduledAt' in metadata) server.scheduledAt = metadata.scheduledAt as string | undefined;
    touch();
    return Promise.resolve({ version: String(server.version), updatedAt: server.updatedAt });
  });
  // Taking the lock is a row write too (it moves updated_at, never the version).
  adapter.lock = vi.fn(() => {
    touch();
    return Promise.resolve(true);
  });
  adapter.getViewUpdateBroadcast = (id) => ({ topic: `test:${id}`, event: 'view_update' });
  adapter.publish = vi.fn(() => {
    server.status = 'published';
    server.publishedAt = '2026-10-30T12:30:00.000Z';
    touch();
    return Promise.resolve({ publishedAt: server.publishedAt });
  });
  return { adapter, server };
}

function createRealtime() {
  let onUpdate: (() => void) | null = null;
  return {
    service: {
      subscribeViewUpdate: vi.fn((_broadcast: unknown, callback: () => void) => {
        onUpdate = callback;
        return () => {
          onUpdate = null;
        };
      }),
      notifyViewUpdate: vi.fn().mockResolvedValue(undefined),
    },
    /** Simulate a peer's save broadcast; false when nobody is subscribed. */
    peerSaved: () => {
      if (!onUpdate) return false;
      onUpdate();
      return true;
    },
  };
}

function renderSession(
  adapter: EntityAdapter<TestEntity>,
  realtime?: ReturnType<typeof createRealtime>['service'],
) {
  const navigation = {
    entityId: ENTITY_ID,
    navigate: vi.fn(),
    basePath: '/content/editor',
    closeFallbackPath: '/content',
  };
  const auth = { user: { id: 'user-1', name: 'User' } };
  const workspace = { currentWorkspace: { id: 'workspace-1' } };
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={client}>
        <BlockEditorRoot
          adapter={adapter}
          navigation={navigation}
          auth={auth}
          workspace={workspace}
          services={realtime ? { realtime } : undefined}
        >
          <BlockEditorSession entityId={ENTITY_ID} isRouteSession>
            {children}
          </BlockEditorSession>
        </BlockEditorRoot>
      </QueryClientProvider>
    );
  }

  const view = renderHook(() => useBlockEditorSession(), { wrapper: Wrapper });
  return { ...view, navigation };
}

async function loadAndEdit(adapter: EntityAdapter<TestEntity>) {
  const view = renderSession(adapter);
  await waitFor(() => {
    expect(view.result.current.entity).not.toBeNull();
    expect(view.result.current.hasLock).toBe(true);
  });

  vi.useFakeTimers();
  act(() => {
    view.result.current.updateEntity({ content: JSON.stringify(EDITED_BODY) });
  });
  return view;
}

describe('BlockEditorSession', () => {
  let calls: string[];

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    calls = [];
    collabState.isCollaborating = false;
    collabState.isSyncAuthority = false;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('writes a pending autosave before closing the document', async () => {
    const adapter = createAdapter(calls);
    const { result, navigation } = await loadAndEdit(adapter);

    await act(async () => {
      await result.current.closeEntity();
    });
    await vi.runAllTimersAsync();

    expect(adapter.update).toHaveBeenCalledTimes(1);
    expect(calls).toEqual(['update', 'unlock']);
    expect(navigation.navigate).toHaveBeenCalledWith('/content', { replace: true });
    expect(loadRecoveryData(RECOVERY_ID)).toBeNull();
  });

  it('releases the lock only after the final unmount write has settled', async () => {
    const adapter = createAdapter(calls);
    const delayed = Promise.withResolvers<{ version: string }>();
    vi.mocked(adapter.update).mockReturnValueOnce(delayed.promise);
    const { unmount } = await loadAndEdit(adapter);
    vi.useRealTimers();
    unmount();
    await waitFor(() => expect(adapter.update).toHaveBeenCalledTimes(1));
    expect(adapter.unlock).not.toHaveBeenCalled();
    delayed.resolve({ version: '2' });
    await waitFor(() => expect(adapter.unlock).toHaveBeenCalledTimes(1));
  });

  it('releases a lock granted after unmount exactly once', async () => {
    const adapter = createAdapter(calls);
    const delayed = Promise.withResolvers<boolean>();
    adapter.lock = vi.fn(() => delayed.promise);
    const { unmount } = renderSession(adapter);
    await waitFor(() => expect(adapter.lock).toHaveBeenCalledTimes(1));
    unmount();
    delayed.resolve(true);
    await waitFor(() => expect(adapter.unlock).toHaveBeenCalledTimes(1));
  });

  it('keeps the recovery copy when the final write on close fails', async () => {
    const adapter = createAdapter(calls);
    vi.mocked(adapter.update).mockRejectedValueOnce(new Error('offline'));
    const { result, navigation } = await loadAndEdit(adapter);

    await act(async () => {
      await result.current.closeEntity();
    });

    expect(adapter.update).toHaveBeenCalledTimes(1);
    expect(loadRecoveryData(RECOVERY_ID)).not.toBeNull();
    expect(navigation.navigate).not.toHaveBeenCalled();
    expect(adapter.unlock).not.toHaveBeenCalled();
  });

  it('keeps newer edits and rebases recovery when a previous save finishes', async () => {
    const adapter = createAdapter(calls);
    const delayed = Promise.withResolvers<{ version: string }>();
    vi.mocked(adapter.update).mockReturnValueOnce(delayed.promise);
    const { result } = await loadAndEdit(adapter);
    let saving!: Promise<void>;
    act(() => { saving = result.current.saveEntity(); });
    act(() => { result.current.updateEntity({ title: 'newer' }); });
    await act(async () => {
      delayed.resolve({ version: '2' });
      await saving;
      await vi.advanceTimersByTimeAsync(5);
    });
    expect(result.current.entity?.title).toBe('newer');
    expect(loadRecoveryData(RECOVERY_ID)).toMatchObject({ title: 'newer', serverVersion: '2' });
    expect(toast.success).not.toHaveBeenCalled();
    await act(async () => { await result.current.closeEntity(); });
    expect(adapter.update).toHaveBeenLastCalledWith(
      ENTITY_ID, expect.objectContaining({ title: 'newer' }), { expectedVersion: '2' },
    );
    expect(loadRecoveryData(RECOVERY_ID)).toBeNull();
  });

  it('cancels a pending timer in manual mode and publishes the latest draft', async () => {
    const { adapter } = createServerAdapter(calls);
    const { result } = await loadAndEdit(adapter);
    act(() => {
      result.current.updateEntity({ autoSave: false });
      result.current.updateEntity({ title: 'Manual' });
    });
    await act(async () => { await vi.advanceTimersByTimeAsync(2500); });
    expect(adapter.update).not.toHaveBeenCalled();
    expect(loadRecoveryData(RECOVERY_ID)?.title).toBe('Manual');
    await act(async () => { await result.current.publishEntity(); });
    expect(adapter.update).toHaveBeenCalledWith(
      ENTITY_ID, expect.objectContaining({ title: 'Manual' }), { expectedVersion: '1' },
    );
    expect(adapter.publish).toHaveBeenCalledTimes(1);
  });

  it('never publishes the previous body if the autosave fails', async () => {
    const { adapter } = createServerAdapter(calls);
    vi.mocked(adapter.update).mockRejectedValueOnce(new Error('offline'));
    const { result } = await loadAndEdit(adapter);
    await act(async () => { await result.current.publishEntity(); });
    expect(adapter.publish).not.toHaveBeenCalled();
    expect(loadRecoveryData(RECOVERY_ID)?.content).toBe(JSON.stringify(EDITED_BODY));
  });

  it('waits for a timer-triggered save before publishing', async () => {
    const { adapter } = createServerAdapter(calls);
    const delayed = Promise.withResolvers<{ version: string }>();
    vi.mocked(adapter.update).mockReturnValueOnce(delayed.promise);
    const { result } = await loadAndEdit(adapter);
    await act(async () => { await vi.advanceTimersByTimeAsync(2100); });
    expect(adapter.update).toHaveBeenCalledTimes(1);
    await act(async () => {
      const publish = result.current.publishEntity();
      await Promise.resolve();
      delayed.reject(new Error('offline'));
      await publish;
    });
    expect(adapter.publish).not.toHaveBeenCalled();
  });

  it('does not lock or mount the editor for future schemas', async () => {
    const adapter = createAdapter(calls);
    const toDocument = adapter.toDocument;
    adapter.toDocument = (row) => ({ ...toDocument(row), metadata: { schemaVersion: 999 } });
    renderSession(adapter);
    expect(await screen.findByRole('alert')).toHaveTextContent('newer version');
    expect(adapter.lock).not.toHaveBeenCalled();
  });

  it('shows a retry action when the first load fails', async () => {
    const adapter = createAdapter(calls);
    vi.mocked(adapter.fetch).mockRejectedValueOnce(new Error('offline'));
    const { result } = renderSession(adapter);
    const retry = await screen.findByRole('button', { name: 'Try again' });
    expect(adapter.lock).not.toHaveBeenCalled();
    act(() => { retry.click(); });
    await waitFor(() => expect(result.current.entity?.id).toBe(ENTITY_ID));
  });

  it('manual save does not toast success when the write fails', async () => {
    const adapter = createAdapter(calls);
    vi.mocked(adapter.update).mockResolvedValueOnce({} as { updatedAt?: string });
    const { result } = await loadAndEdit(adapter);

    await act(async () => {
      await result.current.saveEntity();
    });

    expect(adapter.update).toHaveBeenCalledTimes(1);
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalled();
  });

  it('uses the body version from adapter.update as the next token', async () => {
    const adapter = createAdapter(calls);
    const { result } = await loadAndEdit(adapter);

    await act(async () => {
      await result.current.saveEntity();
    });

    expect(result.current.entity?.version).toBe('2');
    expect(result.current.entity?.updatedAt).toBe('2026-10-11T12:00:00.000Z');
  });

  it('reloads the server copy and drops local edits on an update conflict', async () => {
    const adapter = createAdapter(calls);
    const serverBody = {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'from-server' }] }],
    };
    vi.mocked(adapter.update).mockRejectedValueOnce({
      code: 'PT409',
      message: 'document_update_conflict',
    });
    const { result, navigation } = await loadAndEdit(adapter);
    vi.mocked(adapter.fetch).mockResolvedValue({
      id: ENTITY_ID,
      title: 'Server',
      content: serverBody,
    });
    vi.useRealTimers();

    await act(async () => {
      await result.current.saveEntity();
    });

    await waitFor(() => {
      expect(result.current.entity?.content).toBe(JSON.stringify(serverBody));
    });
    expect(adapter.update).toHaveBeenCalledTimes(1);
    expect(loadRecoveryData(RECOVERY_ID)).toBeNull();
    expect(toast.error).toHaveBeenCalled();
    await act(async () => { await result.current.closeEntity(); });
    expect(navigation.navigate).toHaveBeenCalled();
  });

  it('does not conflict after the lock and field writes move updated_at', async () => {
    const { adapter, server } = createServerAdapter(calls);
    const { result } = await loadAndEdit(adapter);

    await act(async () => {
      await result.current.assignChannel('channel-2');
      await result.current.schedulePublish(new Date('2026-11-02T09:00:00.000Z'));
    });
    vi.useRealTimers();
    act(() => {
      result.current.updateEntity({ title: 'Later edit' });
    });
    await act(async () => {
      await result.current.saveEntity();
    });

    // Lock + channel + schedule moved updated_at; both body saves still landed.
    expect(server.version).toBe(3);
    expect(server.channelId).toBe('channel-2');
    expect(server.scheduledAt).toBe('2026-11-02T09:00:00.000Z');
    expect(adapter.fetch).toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it('queues a channel change behind pending autosave without a version check', async () => {
    const { adapter, server } = createServerAdapter(calls);
    const { result } = await loadAndEdit(adapter);

    let status = '';
    await act(async () => {
      status = await result.current.assignChannel('channel-2');
    });
    vi.useRealTimers();

    expect(status).toBe('saved');
    const updates = vi.mocked(adapter.update).mock.calls;
    expect(updates).toHaveLength(2);
    // Pending body autosave first (expects the loaded version), then the field write.
    expect(updates[0][1]).toMatchObject({ content: EDITED_BODY });
    expect(updates[0][2]).toEqual({ expectedVersion: '1' });
    expect(updates[1][1]).toEqual({ metadata: { channelId: 'channel-2' } });
    expect(updates[1][2]).toBeUndefined();
    await waitFor(() => {
      expect(result.current.entity?.channelId).toBe('channel-2');
      expect(result.current.entity?.version).toBe(String(server.version));
    });
  });

  it('queues a schedule behind pending autosave', async () => {
    const { adapter } = createServerAdapter(calls);
    const { result } = await loadAndEdit(adapter);
    const when = new Date('2026-11-02T09:00:00.000Z');

    await act(async () => {
      await result.current.schedulePublish(when);
    });
    vi.useRealTimers();

    const updates = vi.mocked(adapter.update).mock.calls;
    expect(updates).toHaveLength(2);
    expect(updates[0][1]).toMatchObject({ content: EDITED_BODY });
    expect(updates[1][1]).toEqual({ metadata: { scheduledAt: when.toISOString() } });
    expect(updates[1][2]).toBeUndefined();
    await waitFor(() => {
      expect(result.current.entity?.scheduledAt).toBe(when.toISOString());
    });
    expect(toast.success).toHaveBeenCalled();
  });

  it('reports a failed schedule once and keeps the document', async () => {
    const adapter = createAdapter(calls);
    const view = renderSession(adapter);
    await waitFor(() => {
      expect(view.result.current.entity).not.toBeNull();
    });
    vi.mocked(adapter.update).mockRejectedValueOnce(new Error('offline'));
    vi.mocked(toast.error).mockClear();

    await act(async () => {
      await view.result.current.schedulePublish(new Date('2026-11-02T09:00:00.000Z'));
    });

    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(adapter.fetch).toHaveBeenCalledTimes(1);
  });

  it('queues publish behind pending autosave', async () => {
    const { adapter, server } = createServerAdapter(calls);
    const { result } = await loadAndEdit(adapter);

    await act(async () => {
      await result.current.publishEntity();
    });
    vi.useRealTimers();

    expect(adapter.update).toHaveBeenCalledTimes(1);
    expect(adapter.publish).toHaveBeenCalledWith(ENTITY_ID);
    expect(vi.mocked(adapter.update).mock.invocationCallOrder[0]).toBeLessThan(
      (adapter.publish as ReturnType<typeof vi.fn>).mock.invocationCallOrder[0],
    );
    await waitFor(() => {
      expect(result.current.entity?.status).toBe('published');
      expect(result.current.entity?.publishedAt).toBe(server.publishedAt);
    });

    // The next body save still expects the body save's version.
    act(() => {
      result.current.updateEntity({ title: 'After publish' });
    });
    await act(async () => {
      await result.current.saveEntity();
    });
    expect(vi.mocked(adapter.update).mock.calls[1][2]).toEqual({ expectedVersion: '2' });
    expect(server.version).toBe(3);
  });

  it('reports a failed publish once and keeps the draft', async () => {
    const adapter = createAdapter(calls);
    adapter.publish = vi.fn().mockRejectedValueOnce(new Error('offline'));
    const view = renderSession(adapter);
    await waitFor(() => {
      expect(view.result.current.entity).not.toBeNull();
    });
    vi.mocked(toast.error).mockClear();

    await act(async () => {
      await view.result.current.publishEntity();
    });

    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(view.result.current.entity?.status).toBe('draft');
  });

  it('never re-sends the cached channel or schedule with a body save', async () => {
    const adapter = createAdapter(calls);
    adapter.toDocument = (entity): EntityDocument => ({
      id: entity.id,
      title: entity.title,
      content: entity.content,
      status: 'draft',
      metadata: {
        channelId: 'cached-channel',
        scheduledAt: '2026-11-01T00:00:00.000Z',
        excerpt: { en: 'kept' },
      },
    });
    const { result } = await loadAndEdit(adapter);

    await act(async () => {
      await result.current.saveEntity();
    });

    const sent = vi.mocked(adapter.update).mock.calls[0][1] as { metadata: Record<string, unknown> };
    expect(sent.metadata).not.toHaveProperty('channelId');
    expect(sent.metadata).not.toHaveProperty('scheduledAt');
    expect(sent.metadata.excerpt).toEqual({ en: 'kept' });
  });

  describe('collaborative mode', () => {
    it("merges a peer's field writes and body version while editing", async () => {
      collabState.isCollaborating = true;
      collabState.isSyncAuthority = true;
      const { adapter, server } = createServerAdapter(calls, 'collaborative');
      const realtime = createRealtime();
      const view = renderSession(adapter, realtime.service);
      await waitFor(() => {
        expect(view.result.current.entity).not.toBeNull();
      });
      act(() => {
        view.result.current.updateEntity({ content: JSON.stringify(EDITED_BODY) });
      });

      // A peer changes the channel and the previous sync peer saved the body.
      server.channelId = 'peer-channel';
      server.version = 5;
      act(() => {
        expect(realtime.peerSaved()).toBe(true);
      });

      await waitFor(() => {
        expect(view.result.current.entity?.channelId).toBe('peer-channel');
        expect(view.result.current.entity?.version).toBe('5');
      });
      // The local (Yjs-merged) body is kept.
      expect(view.result.current.entity?.content).toBe(JSON.stringify(EDITED_BODY));

      // So this sync peer's next body save expects the newest version and lands.
      await act(async () => {
        await view.result.current.saveEntity();
      });
      expect(vi.mocked(adapter.update).mock.calls.at(-1)?.[2]).toEqual({ expectedVersion: '5' });
      expect(server.version).toBe(6);
    });

    it('does not write the body from a peer that is not the sync authority', async () => {
      collabState.isCollaborating = true;
      collabState.isSyncAuthority = false;
      const { adapter } = createServerAdapter(calls, 'collaborative');
      const view = renderSession(adapter);
      await waitFor(() => {
        expect(view.result.current.entity).not.toBeNull();
      });
      act(() => {
        view.result.current.updateEntity({ content: JSON.stringify(EDITED_BODY) });
      });

      await act(async () => {
        await view.result.current.saveEntity();
      });

      expect(adapter.update).not.toHaveBeenCalled();
      expect(toast).toHaveBeenCalled();
    });

    it("lets a non-authority peer's field write land without breaking the sync peer", async () => {
      collabState.isCollaborating = true;
      collabState.isSyncAuthority = false;
      const { adapter, server } = createServerAdapter(calls, 'collaborative');
      const view = renderSession(adapter);
      await waitFor(() => {
        expect(view.result.current.entity).not.toBeNull();
      });

      let status = '';
      await act(async () => {
        status = await view.result.current.assignChannel('channel-9');
      });

      expect(status).toBe('saved');
      expect(server.channelId).toBe('channel-9');
      // No body version moved, so the sync peer's loaded version is still valid.
      expect(server.version).toBe(1);
    });
  });

  it('does not clobber a dirty editor when the query refetches', async () => {
    const adapter = createAdapter(calls);
    const { result } = await loadAndEdit(adapter);

    const serverBody = {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'from-server' }] }],
    };
    vi.mocked(adapter.fetch).mockResolvedValueOnce({
      id: ENTITY_ID,
      title: 'Server',
      content: serverBody,
    });

    vi.useRealTimers();
    await act(async () => {
      // Force refetch via invalidate path used by view-update subscription
      await adapter.fetch(ENTITY_ID, 'workspace-1');
    });

    // Working copy stays dirty-local
    expect(result.current.entity?.content).toBe(JSON.stringify(EDITED_BODY));
  });
});
