import {
  type BlockEditorAiService,
  type EditorAssetService,
  type EntityAdapter,
  type EntityDocument,
  type EditorFeatureFlags,
} from '@publikit/block-editor';
import { placeholderImage } from '../../kit';

/* ----------------------------------------------------------------------------
 * An in-memory entity store and its adapter: what a host writes against its API.
 * -------------------------------------------------------------------------- */

export interface DemoPage {
  id: string;
  title: string;
  body: Record<string, unknown>;
  version: number;
  createdAt: string;
  updatedAt: string;
  authorName: string;
  lockedBy?: string;
  lockedByName?: string;
}

export function demoPage(id: string, title: string, body: Record<string, unknown>, extra: Partial<DemoPage> = {}): DemoPage {
  return {
    id,
    title,
    body,
    version: 1,
    createdAt: '2026-11-02T09:30:00.000Z',
    updatedAt: '2026-11-28T14:05:00.000Z',
    authorName: 'Dana Whitfield',
    ...extra,
  };
}

interface AdapterOptions {
  /** The lock is held by someone else. */
  lockDenied?: boolean;
  /** `fetch` never settles, to hold the loading state. */
  neverLoads?: boolean;
}

function wait<T>(value: T, ms: number): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(value), ms);
  });
}

export function createMemoryAdapter(pages: readonly DemoPage[], options: AdapterOptions = {}): EntityAdapter<DemoPage> {
  const store = new Map(pages.map((page) => [page.id, page]));
  let created = 0;

  return {
    entityType: 'page',
    entityLabel: 'page',
    collaborationEntityType: 'page',
    toDocument: (page): EntityDocument => ({
      id: page.id,
      title: page.title,
      content: page.body,
      status: 'draft',
      version: String(page.version),
      createdAt: page.createdAt,
      updatedAt: page.updatedAt,
      authorName: page.authorName,
      lockedBy: page.lockedBy,
      lockedByName: page.lockedByName,
    }),
    fromDocument: (doc) => ({
      ...(doc.title !== undefined ? { title: doc.title } : {}),
      ...(doc.content ? { body: doc.content } : {}),
    }),
    fetch: (id) => (options.neverLoads ? new Promise<DemoPage | null>(() => undefined) : wait(store.get(id) ?? null, 300)),
    create: (_workspaceId, data) => {
      created += 1;
      const id = `new-${created}`;
      store.set(id, demoPage(id, data.title ?? '', data.body ?? { type: 'doc', content: [{ type: 'paragraph' }] }));
      return wait(id, 200);
    },
    update: (id, data) => {
      const current = store.get(id);
      if (!current) {
        return Promise.reject(new Error(`No page ${id}`));
      }
      const next = { ...current, ...data, version: current.version + 1, updatedAt: new Date().toISOString() };
      store.set(id, next);
      return wait({ version: String(next.version), updatedAt: next.updatedAt }, 400);
    },
    delete: (id) => {
      store.delete(id);
      return Promise.resolve();
    },
    lock: () => Promise.resolve(!options.lockDenied),
    unlock: () => Promise.resolve(),
    setCollaborationMode: () => Promise.resolve(),
  };
}

/* ----------------------------------------------------------------------------
 * Host services.
 * -------------------------------------------------------------------------- */

const CHART = placeholderImage(960, 360, 'Weekly readership', 200);

/** Stored images: the document keeps an id, the host turns it into a URL. */
export const memoryAssets: EditorAssetService = (() => {
  const urls = new Map<string, string>([['chart', CHART]]);
  let uploads = 0;
  return {
    upload: (file) => {
      uploads += 1;
      const attachmentId = `upload-${uploads}`;
      urls.set(attachmentId, URL.createObjectURL(file));
      return wait({ attachmentId, name: file.name, mimeType: file.type }, 500);
    },
    resolveUrl: (attachmentId) => Promise.resolve(urls.get(attachmentId) ?? null),
  };
})();

export const resolveDemoAttachment = memoryAssets.resolveUrl;

const AI_ACTIONS = {
  isPending: false,
  runTextAction: ({ mode, text, targetLocale }: { mode: string; text: string; targetLocale?: string }) =>
    wait(
      {
        output:
          mode === 'translate'
            ? `[${targetLocale ?? 'tr'}] ${text}`
            : mode === 'simplify'
              ? text.split('. ')[0]
              : text.replace(/\s+/g, ' ').trim().replace(/nice to have/, 'optional'),
        durationMs: 900,
        source: 'local',
      },
      900,
    ),
  summarize: ({ text }: { text: string }) => wait({ output: `In short: ${text.split('. ')[0]}.`, durationMs: 800 }, 800),
  generateTitle: () => wait({ output: 'Weekly planning: how the desk sets its priorities', durationMs: 700 }, 700),
  analyzeImage: () =>
    wait(
      { labels: ['chart'], ocrText: [], moderationSafe: true, altText: 'Line chart of weekly readership', titleText: 'Weekly readership' },
      700,
    ),
};

/** A stand-in for the host AI adapter: answers locally after a short delay. */
export const fakeAi: BlockEditorAiService = {
  useCapabilities: () => ({ data: { configured: true, text: true, vision: true, defaultLocale: 'en' } }),
  useActions: () => AI_ACTIONS,
};

/** What the stand-in media picker offers. */
export const LIBRARY = [
  { id: 'chart', file_name: 'Weekly readership.png', attachmentId: 'chart', url: CHART },
  { id: 'team', file_name: 'Team photo.jpg', url: placeholderImage(960, 540, 'Team photo', 20) },
  { id: 'office', file_name: 'Office.jpg', url: placeholderImage(960, 540, 'Office', 150) },
];

/** Document editing without product chrome (workflow, channels, collections, split view, AI). */
export const PLAIN_FLAGS: EditorFeatureFlags = {
  enableMediaLibrary: true,
  enableCollaboration: true,
  enableWorkflow: false,
  enableAssignees: false,
  enableChannels: false,
  enableAI: false,
  enableHeadlineGeneration: false,
  enableCollections: false,
  enableHighlight: true,
  enableSplitView: false,
};
