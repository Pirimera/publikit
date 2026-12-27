import { afterEach, beforeEach, expect, it, vi } from 'bun:test';
import { createPublikitAgent, moveAction, selectionActions, type AgentHost, type AgentState } from '../src/agent';

let host: AgentHost;
let el: HTMLElement;
beforeEach(() => {
  el = document.createElement('div');
  document.body.append(el);
  host = createPublikitAgent({ root: () => el, locale: 'tr', timeoutMs: 250 });
});
afterEach(() => {
  host.dispose();
  el.remove();
  vi.useRealTimers();
});

it('exposes only declared fields and revokes reads, queries and actions together', async () => {
  let permitted = true;
  const state = { value: 'İleti', internal: 'private', items: [{ id: 'safe', label: 'مُراجعة', email: 'private' }] };
  const run = vi.fn();
  host.register({
    id: 'a',
    kind: 'list',
    label: 'İşler',
    element: () => el,
    read: () => (permitted ? state : null),
    actions: { edit: { prepare: () => ({ expected: { value: 'updated' }, run }) } },
  });
  expect(host.client.query({ text: 'işler' })).toHaveLength(1);
  expect(host.client.query({ text: 'مراجعة' })).toHaveLength(1);
  expect(JSON.stringify(host.client.snapshot())).not.toContain('private');
  permitted = false;
  expect(host.client.query({ text: 'işler' })).toEqual([]);
  expect(await host.client.act({ id: 'a', action: 'edit' })).toEqual({ status: 'denied' });
  expect(run).not.toHaveBeenCalled();
});

it('denies a server action without acknowledgement before invoking it', async () => {
  const run = vi.fn();
  host.register({
    id: 'remote',
    label: 'Review',
    element: () => el,
    kind: 'field',
    read: () => ({ value: false }),
    actions: { update: { authority: 'server', prepare: () => ({ expected: { value: true }, run }) } },
  });
  expect(await host.client.act({ id: 'remote', action: 'update' })).toEqual({ status: 'denied' });
  expect(run).not.toHaveBeenCalled();
});

it('verifies controlled state, waits for acknowledgement, and skips a repeated change', async () => {
  vi.useFakeTimers();
  let value = 1;
  const run = vi.fn(() => {
    setTimeout(() => {
      value = 2;
    }, 30);
  });
  const confirm = vi.fn(() => Promise.resolve(true));
  host.register({
    id: 'a',
    label: 'State',
    kind: 'field',
    element: () => el,
    read: () => ({ value }),
    actions: { update: { prepare: () => ({ expected: { value: 2 }, run, confirm }) } },
  });
  const request = { id: 'a', action: 'update' };
  const pending = host.client.act(request);
  expect(await host.client.act(request)).toEqual({ status: 'denied' });
  await vi.advanceTimersByTimeAsync(50);
  expect(await pending).toEqual({ status: 'applied', before: { value: 1 }, after: { value: 2 } });
  expect(await host.client.act(request)).toMatchObject({ status: 'unchanged' });
  expect(run).toHaveBeenCalledOnce();
  expect(confirm).toHaveBeenCalledOnce();
  expect(vi.getTimerCount()).toBe(0);
});

it('discards an old response even when a new surface reuses the same ID', async () => {
  const registration = { id: 'one', label: 'Name', kind: 'field', element: () => el, read: () => ({ value: 'safe' }) };
  const remove = host.register({
    ...registration,
    actions: {
      set: {
        prepare: () => ({
          expected: { value: 'changed' },
          run: () => new Promise<void>(() => undefined),
        }),
      },
    },
  });
  const pending = host.client.act({ id: 'one', action: 'set' });
  remove();
  host.register(registration);
  remove();
  expect(await pending).toEqual({ status: 'stale' });
  expect(host.client.snapshot()).toHaveLength(1);
  host.dispose();
  expect(host.client.snapshot()).toEqual([]);
  expect(await host.client.act({ id: 'one', action: 'set' })).toEqual({ status: 'stale' });
});

it('refuses an ambiguous label, arbitrary method names and a protected ancestor', async () => {
  for (const id of ['a', 'b']) {
    host.register({
      id,
      label: 'Görev',
      kind: 'list',
      element: () => el,
      read: () => ({ value: 1 }),
      actions: { edit: { prepare: () => ({ expected: { value: 1 }, run: vi.fn() }) } },
    });
  }
  expect(await host.client.act({ label: 'görev', action: 'edit' })).toEqual({ status: 'denied' });
  expect(await host.client.act({ id: 'b', action: 'constructor' })).toEqual({ status: 'denied' });
  el.setAttribute('data-agent-hidden', '');
  expect(host.client.snapshot()).toEqual([]);
});

it.each(['timeline', 'sortable-list', 'sortable-lists', 'sortable-tree'])(
  'verifies an explicit %s move and rejects unknown or ambiguous destinations',
  async (kind) => {
    const item = { id: 'a', label: 'Card', group: 'old', position: 1 };
    const targets = [{ id: 'new', label: 'Next' }];
    let state: AgentState = { items: [item], targets };
    const move = moveAction(({ item, target, position }, before) => {
      if (position > 10) return null;
      const expected = { ...before, items: [{ ...item, group: target.id, position }] };
      return {
        expected,
        run: () => {
          state = expected;
        },
      };
    });
    host.register({ id: 'board', kind, label: 'Board', element: () => el, read: () => state, actions: { move } });
    const send = (...args: (string | number)[]) => host.client.act({ id: 'board', action: 'move', args });
    for (const args of [
      ['Card', 'hidden', 1],
      ['Card', 'Next', -1],
      ['Card', 'Next', 90],
      ['Card', 'Next', 0.5],
      ['missing', 'Next', 1],
    ]) {
      expect(await send(...args)).toEqual({ status: 'denied' });
    }
    expect(await send('Card', 'Next', 2)).toMatchObject({
      status: 'applied',
      after: { items: [{ group: 'new', position: 2 }] },
    });
    state.items = [item, { ...item, id: 'b' }];
    expect(await send('Card', 'Next', 2)).toEqual({ status: 'denied' });
    expect(
      moveAction(() => ({ expected: { items: [item] } })).prepare({ items: [item], targets }, ['a', 'new', 3]),
    ).toBeNull();
  },
);

it('allows bulk selection only by explicit grant over a complete list', () => {
  const state = { items: [{ id: 'a', label: 'First' }], value: [] };
  expect(selectionActions().toggleAll).toBeUndefined();
  const { toggleAll } = selectionActions({ bulk: true });
  expect(toggleAll.enabled?.({ ...state, hasMore: true })).toBe(false);
  expect(toggleAll.enabled?.({ ...state, total: 4 })).toBe(false);
  expect(toggleAll.prepare(state, [])?.expected.value).toEqual(['a']);
});
