import { useMemo, useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Badge, Button, Card, Dialog, DialogContent, DialogHeader, DialogTitle } from '@publikit/ui';
import { Toaster } from '@publikit/ui/toast';
import {
  BlockEditorRoot,
  EMPTY_EDITOR_PACKS,
  getDocumentText,
  setDocumentTextMarks,
  useBlockEditorComposer,
  type ActivityPanelProps,
  type EditorOptionalComponents,
  type EditorServices,
  type EntityAdapter,
  type EditorFeatureFlags,
  type HeaderStatusProps,
  type MediaPickerProps,
  type ProofreadPanelProps,
  type SidebarPropertiesProps,
} from '@publikit/block-editor';
import { previewI18n } from './i18n';
import { LIBRARY, PLAIN_FLAGS, memoryAssets, type DemoPage } from './services';

/* ----------------------------------------------------------------------------
 * Host slots.
 * -------------------------------------------------------------------------- */

export function DemoMediaPicker({ open, onOpenChange, onSelect, title, selectLabel }: MediaPickerProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title ?? 'Insert media'}</DialogTitle>
        </DialogHeader>
        <ul className="grid grid-cols-3 gap-3">
          {LIBRARY.map((asset) => (
            <li key={asset.id} className="space-y-2">
              <img src={asset.url} alt="" className="aspect-video w-full rounded-md object-cover" />
              <Button
                size="sm"
                variant="outline"
                className="w-full"
                onClick={() => {
                  onSelect({ ...asset, type: 'image', mime_type: 'image/png' });
                  onOpenChange(false);
                }}
              >
                {selectLabel ?? 'Insert'}: {asset.file_name}
              </Button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

export function DemoActivityPanel({ entity }: ActivityPanelProps) {
  return (
    <div className="space-y-2 p-4 text-sm">
      <p className="font-medium">Activity slot</p>
      <p className="text-muted-foreground">
        The host renders its comments here. It receives the entity: “{entity.title || 'Untitled'}”, status {entity.status}.
      </p>
    </div>
  );
}

export function DemoHeaderStatus({ entityId }: HeaderStatusProps) {
  return <Badge variant="outline">Draft · {entityId}</Badge>;
}

export function DemoSidebarProperties({ entityId }: SidebarPropertiesProps) {
  return (
    <Card className="border-border/50 bg-card/50 p-3 text-xs text-muted-foreground">
      Host property card for <span className="font-medium text-foreground">{entityId}</span>
    </Card>
  );
}

/** Stands in for a real check: it points at every “the” in the body. */
export function DemoProofreadPanel({ entityId }: ProofreadPanelProps) {
  const { editor, editorDoc } = useBlockEditorComposer();
  const [count, setCount] = useState<number | null>(null);

  const markWords = () => {
    if (!editor || !editorDoc) return;
    const { text, rangeAt } = getDocumentText(editorDoc);
    const ranges = [...text.matchAll(/\bthe\b/gi)].flatMap(({ index }) => rangeAt(index, index + 3) ?? []);
    setDocumentTextMarks(editor, ranges.map(({ from, to }) => ({ from, to, tone: 'info' })));
    setCount(ranges.length);
  };

  return (
    <div className="space-y-3 p-4 text-sm">
      <p className="font-medium">Proofread slot</p>
      <p className="text-muted-foreground">The host checks {entityId} here and marks places in the text without changing it.</p>
      <Button size="sm" onClick={markWords} disabled={!editor}>
        Mark every “the”
      </Button>
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {count === null ? 'Nothing marked yet' : `${count} places marked`}
      </p>
    </div>
  );
}

export function DemoCollectionsPanel() {
  return (
    <div className="space-y-2 p-4 text-sm">
      <p className="font-medium">Collections slot</p>
      <ul className="space-y-1 text-muted-foreground">
        <li>Handbook</li>
        <li>Meeting notes</li>
        <li>Templates</li>
      </ul>
    </div>
  );
}

/* ----------------------------------------------------------------------------
 * The host wrapper.
 * -------------------------------------------------------------------------- */

const BASE_PATH = '/pages';
const CLOSED_PATH = '/pages/closed';

const AUTH = { user: { id: 'user-1', name: 'Dana Whitfield', email: 'dana@example.com' }, profileId: 'user-1' };
const WORKSPACE = {
  currentWorkspace: { id: 'office-1', name: 'Newsroom', slug: 'newsroom' },
  mentionMembers: [
    { id: 'user-1', name: 'Dana Whitfield' },
    { id: 'user-2', name: 'Omar Haddad' },
  ],
};

const DEFAULT_SERVICES: EditorServices = { i18n: previewI18n, assets: memoryAssets };

export interface EditorHostProps {
  adapter: EntityAdapter<DemoPage>;
  /** The entity the "route" points at; `undefined` is a route without an id. */
  entityId: string | undefined;
  flags?: Partial<EditorFeatureFlags>;
  components?: EditorOptionalComponents;
  services?: EditorServices;
  children: ReactNode;
}

/**
 * Everything a host mounts around the editor: a React Query client, the root
 * with adapter, navigation, user, workspace and services, and a toaster. The
 * "router" is one piece of state.
 */
export function EditorHost({ adapter, entityId, flags = PLAIN_FLAGS, components, services = DEFAULT_SERVICES, children }: EditorHostProps) {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } }));
  const [route, setRoute] = useState<string | undefined>(entityId);

  const navigation = useMemo(
    () => ({
      entityId: route === 'closed' ? undefined : route,
      navigate: (pathOrDelta: string | number) => {
        if (typeof pathOrDelta === 'string') {
          setRoute(pathOrDelta.startsWith(`${BASE_PATH}/`) ? pathOrDelta.slice(BASE_PATH.length + 1) : 'closed');
        }
      },
      basePath: BASE_PATH,
      closeFallbackPath: CLOSED_PATH,
      resolvePublicPath: (path: string) => `/newsroom${path}`,
    }),
    [route],
  );

  if (route === 'closed') {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
        The editor navigated to its close path.
        <Button size="sm" variant="outline" onClick={() => setRoute(entityId)}>
          Open the page again
        </Button>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <BlockEditorRoot
        adapter={adapter}
        flags={flags}
        extensionPacks={EMPTY_EDITOR_PACKS}
        navigation={navigation}
        auth={AUTH}
        workspace={WORKSPACE}
        components={components}
        services={services}
      >
        {children}
      </BlockEditorRoot>
      <Toaster />
    </QueryClientProvider>
  );
}
