import { describe, expect, it, vi } from 'bun:test';
import type { EditorAwarenessBridge, EditorAwarenessUser } from '../../types/editor-services';
import { AwarenessBridgeHolder } from './useCollaboration';

function fakeBridge() {
  return {
    awareness: {} as EditorAwarenessBridge['awareness'],
    announce: vi.fn(),
    setUser: vi.fn(),
    destroy: vi.fn(),
  };
}

describe('AwarenessBridgeHolder', () => {
  it('creates the bridge on subscribe with the latest identity and destroys it on unsubscribe', () => {
    const holder = new AwarenessBridgeHolder({ name: 'Ada', color: '#111111' });
    const bridge = fakeBridge();
    const create = vi.fn((_user: EditorAwarenessUser) => bridge);
    const store = holder.store(create);

    holder.setUser({ name: 'Ada L.', color: '#111111' });
    expect(create).not.toHaveBeenCalled();
    expect(store.getSnapshot()).toBeNull();

    const notify = vi.fn();
    const unsubscribe = store.subscribe(notify);
    expect(create).toHaveBeenCalledWith({ name: 'Ada L.', color: '#111111' });
    expect(store.getSnapshot()).toBe(bridge);
    expect(notify).toHaveBeenCalledOnce();

    unsubscribe();
    expect(bridge.destroy).toHaveBeenCalledOnce();
    expect(store.getSnapshot()).toBeNull();
  });

  it('pushes identity changes to the live bridge instead of rebuilding it', () => {
    const holder = new AwarenessBridgeHolder({ name: 'Ada', color: '#111111' });
    const bridge = fakeBridge();
    const create = vi.fn(() => bridge);
    holder.store(create).subscribe(() => undefined);

    holder.setUser({ name: 'Grace', color: '#222222' });
    holder.announce();

    expect(create).toHaveBeenCalledOnce();
    expect(bridge.setUser).toHaveBeenCalledWith({ name: 'Grace', color: '#222222' });
    expect(bridge.announce).toHaveBeenCalledOnce();
  });

  it('stays idle without a document', () => {
    const holder = new AwarenessBridgeHolder({ name: 'Ada', color: '#111111' });
    const store = holder.store(null);
    store.subscribe(() => undefined)();
    expect(store.getSnapshot()).toBeNull();
  });
});
