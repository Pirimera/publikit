/** Only display-safe data supplied by the application crosses the read boundary. */
export interface AgentItem {
  id: string;
  label: string;
  group?: string;
  position?: number;
}

export interface AgentState {
  value?: string | boolean | number | string[];
  items?: AgentItem[];
  targets?: AgentItem[];
  total?: number;
  page?: number;
  hasMore?: boolean;
}

export type AgentArgument = string | number | boolean;

export interface AgentPlan {
  /** Complete public state expected after the controlled component commits. */
  expected: AgentState;
  /** Replaces the caller's arguments with validated SDK arguments. */
  args?: AgentArgument[];
  /** For application actions such as routing. SDK surfaces always use their own API. */
  run?: (signal: AbortSignal) => void | Promise<void>;
  /** Required for persisted changes. Resolve only after authoritative acknowledgement. */
  confirm?: (signal: AbortSignal) => Promise<boolean>;
}

export interface AgentAction {
  /** Server-backed actions fail closed if prepare omits an acknowledgement. */
  authority?: 'local' | 'server';
  enabled?: (state: AgentState) => boolean;
  prepare: (before: AgentState, args: readonly AgentArgument[]) => AgentPlan | null;
}

export interface AgentSurface {
  id: string;
  label: string;
  kind: string;
  /** The component itself, or a container holding exactly one matching SDK component. */
  element: () => HTMLElement | null;
  /** Require a matching UI SDK component and invoke actions via its API. */
  sdk?: string;
  /** Return null as soon as read permission is lost. Never return raw server objects. */
  read: () => AgentState | null;
  actions?: Record<string, AgentAction>;
}

export interface AgentSnapshot extends AgentState {
  id: string;
  label: string;
  kind: string;
  actions: string[];
}

export type AgentRequest = ({ id: string; label?: never } | { label: string; id?: never }) & {
  action: string;
  args?: AgentArgument[];
};

export type AgentResult =
  | { status: 'applied' | 'unchanged'; before: AgentState; after: AgentState }
  | { status: 'denied' | 'stale' | 'failed' };

export interface AgentClient {
  snapshot: () => AgentSnapshot[];
  query: (filter: { id?: string; kind?: string; text?: string }) => AgentSnapshot[];
  act: (request: AgentRequest, signal?: AbortSignal) => Promise<AgentResult>;
}

export interface AgentHost {
  /** Only this restricted interface belongs in a tool adapter. */
  client: AgentClient;
  register: (surface: AgentSurface) => () => void;
  dispose: () => void;
}

export interface AgentOptions {
  root: () => HTMLElement | null;
  locale: string;
  timeoutMs?: number;
}
