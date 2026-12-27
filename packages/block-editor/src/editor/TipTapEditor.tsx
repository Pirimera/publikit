import { useEditor, EditorContent } from '@tiptap/react';
import type { Editor } from '@tiptap/react';
import { isChangeOrigin } from '@tiptap/extension-collaboration';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useEditorI18n } from '../i18n/useEditorI18n';
import { cn } from '@publikit/utils';
import { FloatingToolbar } from './FloatingToolbar';
import {
  useEditorCurrentWorkspace,
  useEditorMentionMembers,
  useEditorFeature,
  useEditorOptionalComponents,
  useBlockEditorConfig,
  useEditorServices,
  useEditorFeatureFlags,
} from '../host/BlockEditorRootContext';
import { toast } from '@publikit/ui/toast';
import { buildEditorExtensions } from './buildEditorExtensions';
import {
  CORE_SLASH_CATEGORIES,
  coreSlashCommands,
  filterSlashCommands,
} from './extensions/slashCommandItems';
import { SlashMenu } from './slash/SlashMenu';
import { parseTipTapDocumentJson } from '../lib/contentSchema';
import {
  contentYjsBinding,
  markTipTapFragmentSeeded,
} from '../lib/collaboration/contentCollab';
import { FALLBACK_PRESENCE_COLOR } from '../lib/collaboration/types';
import type { HostMediaFilter } from './HostBridge';
import { useBlockEditorAi } from '../ai/BlockEditorAiContext';
import type { TipTapEditorProps, CollaborativeTipTapEditorProps } from '../types';
import { BlockDragRail } from './BlockDragRail';
import { EmbedInsertHost } from './insert/EmbedInsertHost';
import { MediaInsertHost } from './insert/MediaInsertHost';
import { BlockEditorSkeleton } from './BlockEditorSkeleton';
import { CodeBlockToolbar } from './context/CodeBlockToolbar';
import { ImageToolbar } from './context/ImageToolbar';
import { LinkToolbar } from './context/LinkToolbar';
import { TableToolbar } from './context/TableToolbar';
import { MentionMenu } from './mention/MentionMenu';
import { FindReplaceBar } from './search/FindReplaceBar';
import { useCollabSeed } from './hooks/useCollabSeed';
import { useEditorPersistence } from './hooks/useEditorPersistence';
import { useExternalContentSync } from './hooks/useExternalContentSync';
import { useEditableSync } from './hooks/useEditableSync';
import { useHostBridge } from './hooks/useHostBridge';
import { isLiveEditor } from './liveEditor';

export type { HostMediaFilter as MediaPickerFilterType };

function parseContent(content: string | undefined): Record<string, unknown> | undefined {
  if (!content) return undefined;
  const parsed = parseTipTapDocumentJson(content);
  if (!parsed.ok) return undefined;
  return parsed.doc;
}

export function TipTapEditor({
  content,
  onChange,
  onJsonChange,
  placeholder: placeholderProp,
  className,
  readOnly = false,
  collaborationEnabled = false,
  ydoc,
  provider,
  canSeedCollaborativeContent = false,
  currentUser,
  onEditorReady,
  onContentError,
}: TipTapEditorProps & Partial<CollaborativeTipTapEditorProps>) {
  const { t } = useEditorI18n();
  const placeholder = placeholderProp ?? t('chrome.editorPlaceholder');
  const currentWorkspace = useEditorCurrentWorkspace();
  const mentionMembers = useEditorMentionMembers();
  const flags = useEditorFeatureFlags();
  const { extensionPacks } = useBlockEditorConfig();
  const enableMediaLibrary = useEditorFeature('enableMediaLibrary');
  const { MediaPicker } = useEditorOptionalComponents();
  const mediaPickerAvailable = Boolean(enableMediaLibrary && MediaPicker);
  const { assets, errors } = useEditorServices();
  const imageInputRef = useRef<HTMLInputElement>(null);
  const imageAssets = useMemo(
    () =>
      assets
        ? {
            upload: (file: File) => assets.upload(file),
            resolveUrl: (attachmentId: string, options?: { refresh?: boolean }) =>
              assets.resolveUrl(attachmentId, options),
            onError: (error: unknown, file: File) => {
              errors?.report(error, { scope: 'image-upload' });
              toast.error(t('chrome.imageUploadFailed', { name: file.name }));
            },
          }
        : null,
    [assets, errors, t],
  );
  const clickImageInput = useCallback(() => imageInputRef.current?.click(), []);
  const { runTool: runAiTool } = useBlockEditorAi();

  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [mediaPickerFilter, setMediaPickerFilter] = useState<HostMediaFilter>('all');
  const [contentError, setContentError] = useState<Error | null>(null);
  const [embedDialogOpen, setEmbedDialogOpen] = useState(false);
  const embedEditorRef = useRef<Editor | null>(null);

  const isInternalChangeRef = useRef(false);
  const initialContent = useMemo(() => parseContent(content), [content]);
  // Malformed initial input must go through the same barrier as a bad refetch.
  const lastExternalContentRef = useRef<string | undefined>(initialContent ? content : undefined);
  const writeBarrierRef = useRef(false);

  const { schedulePersist, scheduleJsonOnly, onJsonChangeRef } = useEditorPersistence({
    onChange,
    onJsonChange,
    writeBarrierRef,
    isInternalChangeRef,
  });

  // The Y.Doc seed marker is the source of truth — it survives editor rebuilds and reconnects.
  const collabFragmentReady = ydoc != null && contentYjsBinding.isSeeded(ydoc);
  const shouldSeedCollab =
    collaborationEnabled && canSeedCollaborativeContent && !collabFragmentReady;

  const userName = currentUser?.name;
  const userColor = currentUser?.color;

  const extensions = useMemo(
    () =>
      buildEditorExtensions({
        packs: extensionPacks,
        enableHighlight: flags.enableHighlight,
        resolveAttachmentUrl: imageAssets?.resolveUrl ?? null,
        uploadImage: imageAssets?.upload ?? null,
        onImageUploadError: imageAssets?.onError ?? null,
        placeholder,
        labels: {
          headingPlaceholder: (level) => t('chrome.headingPlaceholder', { level }),
          anonymousUser: t('chrome.anonymousUser'),
        },
        includeEditorChrome: true,
        preserveDisabledPacks: true,
        collaboration: collaborationEnabled && ydoc ? { ydoc, provider } : null,
      }),
    [extensionPacks, flags.enableHighlight, imageAssets, collaborationEnabled, ydoc, provider, placeholder, t],
  );

  const slashItems = useMemo(
    () =>
      filterSlashCommands(
        [
          ...coreSlashCommands,
          ...extensionPacks.flatMap(({ pack, enabled }) => (enabled ? (pack.slashCommands ?? []) : [])),
        ],
        { mediaPickerAvailable, imageUploadAvailable: Boolean(imageAssets) },
      ),
    [extensionPacks, mediaPickerAvailable, imageAssets],
  );
  const slashCategories = useMemo(
    () => [
      ...CORE_SLASH_CATEGORIES,
      ...extensionPacks.flatMap(({ pack, enabled }) => (enabled ? (pack.slashCategories ?? []) : [])),
    ],
    [extensionPacks],
  );

  const activateWriteBarrier = useCallback(
    (error: Error, disableCollaboration?: () => void) => {
      writeBarrierRef.current = true;
      setContentError(error);
      disableCollaboration?.();
      onContentError?.(error);
    },
    [onContentError],
  );

  const editor = useEditor(
    {
      extensions,
      immediatelyRender: false,
      content: collaborationEnabled && !shouldSeedCollab ? undefined : initialContent,
      editable: !readOnly && !contentError,
      enableContentCheck: true,
      onContentError: ({ error, disableCollaboration }) => {
        activateWriteBarrier(error, disableCollaboration);
      },
      editorProps: {
        attributes: {
          class: 'focus:outline-none',
          'aria-label': t('chrome.documentBody'),
          'aria-multiline': 'true',
          'aria-readonly': String(readOnly || Boolean(contentError)),
        },
      },
      onCreate: ({ editor: created }) => {
        if (writeBarrierRef.current) {
          created.setEditable(false, false);
          return;
        }
        if (shouldSeedCollab && content?.trim() && !initialContent) {
          activateWriteBarrier(new Error('Invalid TipTap document JSON'));
          created.setEditable(false, false);
          return;
        }
        if (shouldSeedCollab && ydoc) {
          markTipTapFragmentSeeded(ydoc);
        }
        onJsonChangeRef.current?.(created.getJSON() as Record<string, unknown>);
      },
      onUpdate: ({ editor: updated, transaction }) => {
        if (writeBarrierRef.current) return;
        const remote = collaborationEnabled && isChangeOrigin(transaction);
        if (remote) {
          scheduleJsonOnly(updated);
          return;
        }
        schedulePersist(updated);
      },
    },
    [extensions],
  );

  // The editor is rebuilt when its extensions change; hand every live instance to the host
  // (an `onCreate` callback can miss the rebuilt one, leaving the host on a destroyed editor).
  useEffect(() => {
    if (editor && !editor.isDestroyed) onEditorReady?.(editor);
  }, [editor, onEditorReady]);

  useCollabSeed({
    editor,
    collaborationEnabled,
    canSeedCollaborativeContent,
    ydoc,
    content,
    activateWriteBarrier,
    onJsonChangeRef,
  });

  useExternalContentSync({
    editor,
    content,
    collaborationEnabled,
    writeBarrierRef,
    isInternalChangeRef,
    lastExternalContentRef,
    activateWriteBarrier,
    onJsonChangeRef,
  });

  useHostBridge({
    editor,
    runAiTool,
    setMediaPickerFilter,
    setMediaPickerOpen,
    setEmbedDialogOpen,
    embedEditorRef,
    openImageUpload: imageAssets ? clickImageInput : null,
  });

  useEditableSync(editor, readOnly, writeBarrierRef, contentError);

  useEffect(() => {
    if (!userName) return;
    const user = { name: userName, color: userColor || FALLBACK_PRESENCE_COLOR };
    provider?.setUser(user);
    if (isLiveEditor(editor) && editor.commands.updateUser) {
      editor.commands.updateUser(user);
    }
  }, [editor, provider, userName, userColor]);

  if (!editor) {
    return <BlockEditorSkeleton label={t('chrome.loading')} lines={8} className="ps-12 pe-4 pt-4" />;
  }

  return (
    <div className={cn('block-editor relative', className)}>
      {contentError ? (
        <div
          role="alert"
          className="mb-3 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          <p className="font-medium">{t('contentError.title')}</p>
          <p className="mt-1 text-muted-foreground">{t('contentError.description')}</p>
        </div>
      ) : null}
      {!contentError ? (
        <>
          <FindReplaceBar editor={editor} canReplace={!readOnly} />
          <FloatingToolbar editor={editor} />
          {!readOnly ? (
            <>
              <LinkToolbar editor={editor} />
              <ImageToolbar editor={editor} />
              <TableToolbar editor={editor} />
              <CodeBlockToolbar editor={editor} />
              <BlockDragRail editor={editor} />
              <SlashMenu
                editor={editor}
                items={slashItems}
                categories={slashCategories}
                translate={t}
              />
              {mentionMembers.length > 0 ? (
                <MentionMenu
                  editor={editor}
                  members={mentionMembers}
                  translate={t}
                />
              ) : null}
            </>
          ) : null}
        </>
      ) : null}
      <EditorContent editor={editor} />

      {enableMediaLibrary && MediaPicker && currentWorkspace?.id && !contentError ? (
        <MediaInsertHost
          editor={editor}
          writeBarrier={Boolean(contentError)}
          extensionPacks={extensionPacks}
          open={mediaPickerOpen}
          onOpenChange={setMediaPickerOpen}
          filterType={mediaPickerFilter}
          workspaceId={currentWorkspace.id}
          MediaPicker={MediaPicker}
        />
      ) : null}

      {imageAssets && !readOnly && !contentError ? (
        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          aria-hidden
          tabIndex={-1}
          onChange={(event) => {
            const files = Array.from(event.target.files ?? []);
            event.target.value = '';
            if (files.length) editor.commands.uploadImages(files);
          }}
        />
      ) : null}

      <EmbedInsertHost
        open={embedDialogOpen}
        onOpenChange={setEmbedDialogOpen}
        embedEditorRef={embedEditorRef}
      />
    </div>
  );
}
