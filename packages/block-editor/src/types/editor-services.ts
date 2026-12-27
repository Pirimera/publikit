/**
 * Host-injected infrastructure services for a package-ready block editor.
 * Missing services → related features degrade gracefully.
 */

import type { Awareness } from 'y-protocols/awareness';
import type * as Y from 'yjs';

// ---------------------------------------------------------------------------
// Realtime (Phase 1)
// ---------------------------------------------------------------------------

export interface EditorRealtimeBroadcast {
  topic: string;
  event: string;
}

/**
 * Private broadcast transport for "entity row changed" view sync.
 * The host can use SSE, WebSocket or another realtime transport.
 */
export interface EditorRealtimeService {
  subscribeViewUpdate(
    broadcast: EditorRealtimeBroadcast,
    onUpdate: () => void,
  ): () => void;

  notifyViewUpdate(
    broadcast: EditorRealtimeBroadcast,
    entityId: string,
  ): Promise<void>;
}

// ---------------------------------------------------------------------------
// Collaboration (Phase 2)
// ---------------------------------------------------------------------------

export interface EditorCollabEntityRef {
  type: string;
  id: string;
}

export interface EditorCollabIdentity {
  userId: string | null;
  userName: string;
  avatarUrl?: string | null;
}

export interface EditorCollabPeer {
  clientId: string;
  userId: string;
  userName: string;
  avatarUrl?: string | null;
  color: string;
  /** ISO timestamp */
  leaseAt: string;
  isSelf: boolean;
}

/** Opaque room transport — only the host backend interprets it. */
export type EditorCollabTransport = object;

export interface EditorCollabRoomOptions {
  entity: EditorCollabEntityRef | null;
  identity: EditorCollabIdentity;
  enabled?: boolean;
  enforceLease?: boolean;
  onPeerJoined?: (peer: EditorCollabPeer) => void;
}

export interface EditorCollabRoomResult {
  others: EditorCollabPeer[];
  clientId: string;
  canEdit: boolean;
  isPrimary: boolean;
  isPresenceReady: boolean;
  remoteEditor: EditorCollabPeer | null;
  isConnected: boolean;
  transport: EditorCollabTransport | null;
  takeOver: () => Promise<void>;
}

export interface EditorYjsBinding<TDoc = null> {
  root: string;
  origin: string;
  seed(doc: Y.Doc, initial: TDoc): void;
  isSeeded(doc: Y.Doc): boolean;
  read(doc: Y.Doc): TDoc | null;
  ownsUndo?: boolean;
}

export interface EditorCollabCrdtOptions {
  entity: EditorCollabEntityRef | null;
  userId: string | null;
  binding: EditorYjsBinding;
  transport: EditorCollabTransport | null;
  enabled?: boolean;
  onRemoteDocument: () => void;
}

export interface EditorCollabCrdtResult {
  isLive: boolean;
  doc: Y.Doc | null;
}

export interface EditorAwarenessUser {
  name: string;
  color: string;
}

export interface EditorAwarenessBridgeOptions {
  doc: Y.Doc;
  transport: EditorCollabTransport;
  clientId: string;
  user: EditorAwarenessUser;
}

/** TipTap CollaborationCaret provider shape. */
export interface EditorAwarenessBridge {
  awareness: Awareness;
  announce(): void;
  setUser(user: EditorAwarenessUser): void;
  destroy(): void;
}

/**
 * Host collaboration backend. Methods named `use*` are React hooks and must be
 * called unconditionally from the editor's `useCollaboration` (use noop backend when omitted).
 */
export interface EditorCollaborationBackend {
  useEnabled(): boolean;
  useRoom(options: EditorCollabRoomOptions): EditorCollabRoomResult;
  useCrdt(options: EditorCollabCrdtOptions): EditorCollabCrdtResult;
  createAwarenessBridge(options: EditorAwarenessBridgeOptions): EditorAwarenessBridge;
  presenceColorFromId(id: string): string;
}

// ---------------------------------------------------------------------------
// AI (Phase 5d — host implements transport; package stays vendor-agnostic)
// ---------------------------------------------------------------------------

export type BlockEditorAiTextActionMode =
  | 'proofread'
  | 'improve_writing'
  | 'fix_grammar'
  | 'simplify'
  | 'translate';

export interface BlockEditorAiRequestContext {
  /** Host scope (workspace, tenant, project, …). The package does not interpret it. */
  scopeId: string;
  locale: string;
  signal?: AbortSignal;
}

export interface BlockEditorAiCapabilities {
  configured: boolean;
  text: boolean;
  vision: boolean;
  defaultLocale: string;
}

export interface BlockEditorAiCapabilitiesResult {
  data: BlockEditorAiCapabilities | undefined;
}

export interface BlockEditorAiTextResult {
  output: string;
  durationMs?: number;
  inferenceMs?: number;
  source?: string;
}

export interface BlockEditorAiVisionResult {
  labels: string[];
  ocrText: string[];
  moderationSafe: boolean | null;
  partial?: boolean;
  altText: string;
  titleText: string;
}

export interface BlockEditorAiFeedback {
  action: BlockEditorAiTextActionMode;
  input: string;
  modelOutput: string;
  humanCorrection: string;
  locale?: string;
  rating?: number;
}

export interface BlockEditorAiActions {
  isPending: boolean;
  runTextAction(
    context: BlockEditorAiRequestContext & {
      mode: BlockEditorAiTextActionMode;
      text: string;
      targetLocale?: string;
    },
  ): Promise<BlockEditorAiTextResult>;
  summarize(
    context: BlockEditorAiRequestContext & { text: string },
  ): Promise<BlockEditorAiTextResult>;
  generateTitle(
    context: BlockEditorAiRequestContext & {
      content: string;
      currentTitle?: string;
    },
  ): Promise<BlockEditorAiTextResult>;
  analyzeImage(
    context: BlockEditorAiRequestContext & { imageUrl: string },
  ): Promise<BlockEditorAiVisionResult>;
  /**
   * Extension-contributed document tool (for example a publishing SEO pack).
   * The package forwards typed input/output but does not interpret the domain.
   */
  runTool?<TResult = unknown>(
    context: BlockEditorAiRequestContext & {
      tool: string;
      input: unknown;
    },
  ): Promise<TResult>;
  submitFeedback?(
    context: Omit<BlockEditorAiRequestContext, 'signal'> & BlockEditorAiFeedback,
  ): Promise<void>;
}

/**
 * Host AI document-tool adapter. It owns provider prompts, transport, response
 * parsing, model cleanup and observability metadata. `use*` methods are React
 * hooks and must be called unconditionally.
 * (use `noopAiService` when omitted).
 */
export interface BlockEditorAiService {
  useCapabilities(scopeId: string | undefined): BlockEditorAiCapabilitiesResult;
  useActions(): BlockEditorAiActions;
}

// ---------------------------------------------------------------------------
// i18n (Phase 4)
// ---------------------------------------------------------------------------

export type EditorTranslate = (
  key: string,
  options?: Record<string, unknown>,
) => string;

export interface EditorI18nInstance {
  language: string;
  dir: () => string;
}

export interface EditorI18nApi {
  t: EditorTranslate;
  i18n: EditorI18nInstance;
}

/**
 * Host i18n backend. `useTranslation` is a React hook — call unconditionally
 * (the package's English catalog is used when omitted).
 *
 * The returned `t` must be referentially stable while the language is
 * unchanged (e.g. i18next's `t`, or a `useCallback` around it): editor hooks
 * list `t` in memo deps, and a new `t` per render rebuilds the TipTap
 * extensions (and the editor) on every render.
 *
 * Keys and English copy live in `@publikit/block-editor/i18n/en.json`
 * (`tr.json`, `ar.json` ship alongside); load them into the host's
 * translation namespace.
 */
export interface EditorI18nBridge {
  useTranslation(): EditorI18nApi;
}

// ---------------------------------------------------------------------------
// Assets (stored images/files)
// ---------------------------------------------------------------------------

export interface EditorUploadedAsset {
  /** Host reference stored in the document (`image.attrs.attachmentId`). */
  attachmentId: string;
  name: string;
  mimeType?: string | null;
}

/**
 * Host storage for files that belong to the edited entity. Documents keep the
 * `attachmentId`, never a URL (host URLs may expire); the editor resolves it
 * whenever it renders the image.
 */
export interface EditorAssetService {
  upload(file: File): Promise<EditorUploadedAsset>;
  /**
   * Display URL, or null when the viewer may not see it. `refresh` means the
   * previous URL failed to load (expired) — bypass any cache.
   */
  resolveUrl(attachmentId: string, options?: { refresh?: boolean }): Promise<string | null>;
}

// ---------------------------------------------------------------------------
// Error reporting
// ---------------------------------------------------------------------------

/** Where a non-fatal editor failure happened. */
export type EditorErrorScope = 'image-upload' | 'recovery-save';

/**
 * Host error sink (logging / observability). The editor already shows the
 * user-facing message; this only receives the underlying error.
 */
export interface EditorErrorReporter {
  report(error: unknown, context: { scope: EditorErrorScope }): void;
}

export interface EditorServices {
  realtime?: EditorRealtimeService;
  collaboration?: EditorCollaborationBackend;
  ai?: BlockEditorAiService;
  i18n?: EditorI18nBridge;
  assets?: EditorAssetService;
  errors?: EditorErrorReporter;
}
