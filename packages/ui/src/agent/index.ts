import { createAgent } from '@ui-sdk/react/agent';
import { elementOf } from '@ui-sdk/react/observe';
import type {
  AgentArgument,
  AgentRequest,
  AgentHost,
  AgentItem,
  AgentOptions,
  AgentResult,
  AgentSnapshot,
  AgentState,
  AgentSurface,
} from './types';

export type { AgentMove } from './actions';
export type * from './types';
export { moveAction, selectionActions } from './actions';

const protectedFields =
  '[data-agent-hidden],[data-agent-secret],input[type=password],[autocomplete~=one-time-code],[autocomplete*=cc-]';
const blocked = protectedFields + ',[hidden],[inert],[aria-hidden="true"]';
const locked = ':disabled,[readonly],[aria-disabled="true"],[aria-readonly="true"],[data-agent-confirm]';

function scalar(value: unknown): value is AgentArgument {
  return (
    typeof value === 'string' || typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value))
  );
}

function copyItem({ id, label, group, position }: AgentItem): AgentItem {
  if (typeof id !== 'string' || typeof label !== 'string') throw Error();
  return { id, label, ...(typeof group === 'string' && { group }), ...(Number.isFinite(position) && { position }) };
}

// Never forward an SDK snapshot, nested application object, raw error, or DOM text.
function project(state: AgentState): AgentState {
  const { value, items, targets, total, page, hasMore } = state;
  const copy: AgentState = {};
  if (scalar(value)) copy.value = value;
  if (Array.isArray(value) && value.every((v) => typeof v === 'string')) copy.value = [...value];
  if (items) copy.items = items.map(copyItem);
  if (targets) copy.targets = targets.map(copyItem);
  if (Number.isFinite(total)) copy.total = total;
  if (Number.isFinite(page)) copy.page = page;
  if (typeof hasMore === 'boolean') copy.hasMore = hasMore;
  return copy;
}

function same(a: unknown, b: unknown) {
  return JSON.stringify(a) === JSON.stringify(b);
}

interface Registration {
  surface: AgentSurface;
  lifetime: AbortController;
}

/** Create before mounting SDK components. Each instance belongs to one session and document. */
export function createPublikitAgent({ root, locale, timeoutMs = 3000 }: AgentOptions): AgentHost {
  const records = new Map<string, Registration>();
  const fold = (s: string) =>
    s
      .trim()
      .toLocaleLowerCase(locale)
      .normalize('NFD')
      .replace(/[\p{M}\u0640]/gu, '');
  let closed = false;
  let running = false;
  type Permit = (ref: string, action: string, args: unknown[]) => boolean;
  let permit: Permit | undefined;
  const sdk = createAgent({ allow: (step) => !step.confirm && !!permit?.(step.ref, step.action, step.args) });

  function inspect(entry: Registration, components: ReturnType<typeof sdk.snapshot>) {
    const { surface, lifetime } = entry;
    const { id, label, kind, actions } = surface;
    if (closed || lifetime.signal.aborted || records.get(id) !== entry) return;
    const container = root();
    const el = surface.element();
    if (
      !el?.isConnected ||
      !container?.contains(el) ||
      el.closest(blocked) ||
      el.checkVisibility?.({ visibilityProperty: true }) === false ||
      el.querySelector(protectedFields)
    )
      return;
    const matches = surface.sdk
      ? components.filter((c) => {
          if (c.component !== surface.sdk || c.offPage) return false;
          const node = elementOf(c.ref);
          return node && el.contains(node) && !node.closest(blocked);
        })
      : [];
    if (surface.sdk && matches.length !== 1) return;
    const component = matches[0];
    if (component?.value === '[redacted]') return;
    const raw = surface.read();
    if (!raw) return;
    const state = project(raw);
    const names =
      el.closest(locked) || component?.confirm
        ? []
        : Object.keys(actions ?? {}).filter((name) => {
            if (component && !component.actions.includes(name)) return false;
            return actions?.[name].enabled?.(state) ?? true;
          });
    const view: AgentSnapshot = { id, label, kind, ...state, actions: names };
    return { el, state, view, ref: component?.ref };
  }

  function available() {
    if (closed || !records.size) return [];
    try {
      const components = sdk.snapshot();
      return Array.from(records.values()).flatMap((entry) => {
        const item = inspect(entry, components);
        return item ? [{ entry, ...item }] : [];
      });
    } catch {
      return [];
    }
  }

  async function act(request: AgentRequest, signal?: AbortSignal): Promise<AgentResult> {
    if (closed || signal?.aborted) return { status: 'stale' };
    if (running) return { status: 'denied' };
    try {
      if (
        !request ||
        typeof request.action !== 'string' ||
        (typeof request.id === 'string') === (typeof request.label === 'string')
      )
        return { status: 'denied' };
      const { action, args = [] } = request;
      if (!Array.isArray(args) || !args.every(scalar)) return { status: 'denied' };
      const candidates = available().filter(({ view }) =>
        request.id !== undefined
          ? view.id === request.id
          : typeof request.label === 'string' && fold(view.label) === fold(request.label),
      );
      if (candidates.length !== 1) return { status: 'denied' };
      const { entry, el, ref, state: before, view } = candidates[0];
      if (!view.actions.includes(action)) return { status: 'denied' };
      const policy = entry.surface.actions?.[action];
      const plan = policy?.prepare(project(before), [...args]);
      if (!plan || (policy?.authority === 'server' && !plan.confirm) || (ref ? !!plan.run : !plan.run))
        return { status: 'denied' };
      const expected = project(plan.expected);
      if (same(before, expected)) return { status: 'unchanged', before, after: expected };
      const job = new AbortController();
      const cancel = () => job.abort();
      const session = entry.lifetime.signal;
      const stale = () => closed || session.aborted || !!signal?.aborted;
      const current = () => {
        if (job.signal.aborted || stale()) return;
        const now = inspect(entry, sdk.snapshot());
        return now?.el === el && now.ref === ref ? now : undefined;
      };
      const authorized = () => {
        const now = current();
        return !!now?.view.actions.includes(action) && same(now.state, before);
      };
      const execute = async (): Promise<AgentResult> => {
        if (!authorized()) return { status: 'stale' };
        if (ref) {
          const checked = plan.args ?? [...args];
          permit = (target, method, params) =>
            target === ref && method === action && same(params, checked) && authorized();
          const result = await sdk.act({ steps: [{ ref, action, args: checked }] }, { signal: job.signal });
          if (!current()) return { status: 'stale' };
          if (!result.ok) return { status: 'failed' };
        } else {
          await plan.run?.(job.signal);
        }
        if (!current()) return { status: 'stale' };
        if (plan.confirm && !(await plan.confirm(job.signal))) return { status: 'failed' };
        // React can commit a controlled update after the SDK has returned.
        while (!job.signal.aborted) {
          const now = current();
          if (!now) return { status: 'stale' };
          if (same(now.state, expected)) return { status: 'applied', before, after: now.state };
          await new Promise((resolve) => setTimeout(resolve, 16));
        }
        return { status: 'stale' };
      };
      running = true;
      const timer = setTimeout(cancel, timeoutMs);
      session.addEventListener('abort', cancel, { once: true });
      signal?.addEventListener('abort', cancel, { once: true });
      try {
        const stopped = new Promise<AgentResult>((resolve) =>
          job.signal.addEventListener('abort', () => resolve({ status: stale() ? 'stale' : 'failed' }), { once: true }),
        );
        const result = await Promise.race([stopped, execute()]);
        return stale() ? { status: 'stale' } : result;
      } finally {
        permit = undefined;
        running = false;
        clearTimeout(timer);
        session.removeEventListener('abort', cancel);
        signal?.removeEventListener('abort', cancel);
        job.abort();
      }
    } catch {
      return { status: 'failed' };
    }
  }

  return {
    client: {
      snapshot: () => available().map((item) => item.view),
      query: (filter) => {
        if (
          !filter ||
          [filter.id, filter.kind, filter.text].some((value) => value !== undefined && typeof value !== 'string')
        )
          return [];
        const { id, kind, text } = filter;
        return available()
          .map((item) => item.view)
          .filter(
            (item) =>
              (!id || item.id === id) &&
              (!kind || item.kind === kind) &&
              (!text ||
                [
                  item.label,
                  ...(item.items ?? []).map((row) => row.label),
                  ...(item.targets ?? []).map((row) => row.label),
                ].some((label) => fold(label).includes(fold(text)))),
          );
      },
      act,
    },
    register(surface) {
      if (closed || !surface.id || records.has(surface.id)) throw Error('Invalid agent registration');
      const entry = { surface, lifetime: new AbortController() };
      records.set(surface.id, entry);
      return () => {
        if (records.get(surface.id) === entry) records.delete(surface.id);
        entry.lifetime.abort();
      };
    },
    dispose() {
      closed = true;
      for (const entry of records.values()) entry.lifetime.abort();
      records.clear();
    },
  };
}
