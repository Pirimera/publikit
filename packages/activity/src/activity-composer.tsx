import { createContext, useContext, useMemo, useRef, useState, type DragEvent, type ReactNode, type Ref } from 'react';
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuInput,
  TriggerMenuItem,
  TriggerMenuList,
  TriggerMenuStatus,
  type TriggerMenuDataItem,
} from '@ui-sdk/react/trigger-menu';
import { AtSign, CornerDownRight, FileText, Loader2, Paperclip, Send, Upload, X } from 'lucide-react';
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
  Button,
  Progress,
  ScrollArea,
  Textarea,
} from '@publikit/ui';
import { cn } from '@publikit/utils';
import { ActivityAvatar } from './activity-avatar';
import { fieldShellClassName } from './field-shell';
import { useActivityLabels } from './labels-context';
import type { ActivityActor, ActivityMentionCandidate } from './types';

interface ComposerState {
  value: string;
  onValueChange: (value: string) => void;
  submit: () => void;
  canSubmit: boolean;
  submitting: boolean;
  disabled: boolean;
  submitOnEnter: boolean;
  onFilesAdd?: (files: File[]) => void;
}

const ComposerContext = createContext<ComposerState | null>(null);

function useComposer(part: string): ComposerState {
  const state = useContext(ComposerContext);
  if (!state) throw new Error(`${part} must be inside ActivityComposer`);
  return state;
}

interface PartProps {
  className?: string;
  children?: ReactNode;
}

export interface ActivityComposerProps extends PartProps {
  value: string;
  onValueChange: (value: string) => void;
  /** Called with non-blank text or with attachments, never while `submitting` or `disabled`. */
  onSubmit: () => void;
  submitting?: boolean;
  disabled?: boolean;
  /** Enter sends and Shift+Enter adds a line; input-method composition passes through. Default true. */
  submitOnEnter?: boolean;
  /** Attachments are waiting, so the comment may be sent without text. */
  hasAttachments?: boolean;
  /**
   * Receives files dropped on the composer, pasted into the field or chosen with
   * `ActivityComposerAttach`. Without it the composer takes no files.
   */
  onFilesAdd?: (files: File[]) => void;
}

function hasFiles(e: DragEvent): boolean {
  return Array.from(e.dataTransfer.types).includes('Files');
}

/**
 * Root of a comment composer: holds the draft and the send rule. Parts go inside in reading
 * order: `ActivityComposerReply`, `ActivityComposerAvatar`, `ActivityComposerField` (with
 * `ActivityComposerAttachments` and an `ActivityComposerToolbar` inside it). With `onFilesAdd`
 * it also takes dropped files, showing a drop target while files are dragged over it.
 */
export function ActivityComposer({
  value,
  onValueChange,
  onSubmit,
  submitting = false,
  disabled = false,
  submitOnEnter = true,
  hasAttachments = false,
  onFilesAdd,
  className,
  children,
}: ActivityComposerProps) {
  const labels = useActivityLabels();
  const canSubmit = !disabled && !submitting && (value.trim().length > 0 || hasAttachments);
  const acceptsFiles = Boolean(onFilesAdd) && !disabled && !submitting;
  // dragenter/dragleave fire for every child crossed; count them to know when the pointer left.
  const [dragDepth, setDragDepth] = useState(0);
  if (!acceptsFiles && dragDepth > 0) setDragDepth(0);
  const state = useMemo<ComposerState>(
    () => ({
      value,
      onValueChange,
      submit: () => {
        if (canSubmit) onSubmit();
      },
      canSubmit,
      submitting,
      disabled,
      submitOnEnter,
      onFilesAdd: acceptsFiles ? onFilesAdd : undefined,
    }),
    [value, onValueChange, onSubmit, canSubmit, submitting, disabled, submitOnEnter, acceptsFiles, onFilesAdd],
  );
  const dropHandlers = onFilesAdd
    ? {
        onDragEnter: (e: DragEvent) => {
          if (!hasFiles(e)) return;
          e.preventDefault();
          if (!acceptsFiles) return;
          setDragDepth((depth) => depth + 1);
        },
        onDragOver: (e: DragEvent) => {
          if (!hasFiles(e)) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = acceptsFiles ? 'copy' : 'none';
        },
        onDragLeave: (e: DragEvent) => {
          if (!hasFiles(e)) return;
          setDragDepth((depth) => Math.max(0, depth - 1));
        },
        onDrop: (e: DragEvent) => {
          if (!hasFiles(e)) return;
          e.preventDefault();
          setDragDepth(0);
          const files = Array.from(e.dataTransfer.files);
          if (acceptsFiles && files.length > 0) onFilesAdd(files);
        },
      }
    : undefined;
  return (
    <ComposerContext.Provider value={state}>
      <div className={cn('relative @container/activity-composer', className)} {...dropHandlers}>
        <div className="grid grid-cols-1 gap-2 p-2 @[16rem]/activity-composer:p-3 @[12rem]/activity-composer:has-[>[data-composer-avatar]]:grid-cols-[auto_minmax(0,1fr)]">
          {children}
        </div>
        {dragDepth > 0 && acceptsFiles ? (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-1 z-10 flex items-center justify-center gap-2 rounded-lg border-2 border-dashed border-primary/50 bg-background/90 text-sm font-medium text-primary"
          >
            <Upload className="h-4 w-4" />
            {labels.dropFiles}
          </div>
        ) : null}
      </div>
    </ComposerContext.Provider>
  );
}

export interface ActivityComposerReplyProps extends PartProps {
  authorName: ReactNode;
  onCancel?: () => void;
}

/** "Replying to …" banner above the field; `children` is the quoted text, cut to one line. */
export function ActivityComposerReply({ authorName, onCancel, className, children }: ActivityComposerReplyProps) {
  const labels = useActivityLabels();
  return (
    <div
      className={cn(
        'col-span-full flex items-center gap-2 rounded-md border border-primary/20 bg-primary/5 px-2 py-1.5 text-xs',
        className,
      )}
    >
      <CornerDownRight aria-hidden className="h-3 w-3 shrink-0 text-primary" />
      <div className="min-w-0 flex-1">
        <span className="text-muted-foreground">{labels.replyingTo} </span>
        <span className="font-medium text-foreground">{authorName}</span>
        <p className="mt-0.5 truncate text-muted-foreground">{children}</p>
      </div>
      {onCancel ? (
        <Button type="button" variant="ghost" size="icon-xs" onClick={onCancel} aria-label={labels.cancelReply}>
          <X />
        </Button>
      ) : null}
    </div>
  );
}

/** The writer's avatar beside the field; hidden when the composer is narrow. */
export function ActivityComposerAvatar({ actor, className }: { actor: ActivityActor; className?: string }) {
  return (
    <div data-composer-avatar="" className={cn('hidden self-start pt-1 @[12rem]/activity-composer:flex', className)}>
      <ActivityAvatar actor={actor} />
    </div>
  );
}

export interface ActivityComposerFieldProps extends PartProps {
  /** Defaults to the `placeholder` label, which also names the field. */
  placeholder?: string;
  /** Everyone who can be mentioned. Typing `@` lists them and narrows the list by name. */
  mentionCandidates?: readonly ActivityMentionCandidate[];
  /** Runs when someone is chosen; `@Name ` is inserted for you. */
  onMentionSelect?: (candidate: ActivityMentionCandidate) => void;
  /** Preferred side of the mention list; it flips when there is no room. Default `above`. */
  mentionPlacement?: 'above' | 'below';
  ref?: Ref<HTMLTextAreaElement>;
}

/** The growing text field with the mention list. Put `ActivityComposerToolbar` inside it. */
export function ActivityComposerField({
  placeholder,
  mentionCandidates,
  onMentionSelect,
  mentionPlacement = 'above',
  ref,
  className,
  children,
}: ActivityComposerFieldProps) {
  const labels = useActivityLabels();
  const composer = useComposer('ActivityComposerField');
  const [mentionListOpen, setMentionListOpen] = useState(false);
  const candidatesById = useMemo(
    () => new Map((mentionCandidates ?? []).map((candidate) => [candidate.id, candidate])),
    [mentionCandidates],
  );
  const triggers = useMemo(
    () => [
      {
        char: '@',
        items: (mentionCandidates ?? []).map((candidate) => ({ value: candidate.id, label: candidate.name })),
      },
    ],
    [mentionCandidates],
  );
  const fieldLabel = placeholder ?? labels.placeholder;

  return (
    <div className={cn(fieldShellClassName, 'min-w-0 px-2.5 pt-2 pb-1.5', className)}>
      <TriggerMenu
        triggers={triggers}
        onOpenChange={setMentionListOpen}
        onSelect={(id) => {
          const candidate = candidatesById.get(id);
          if (candidate) onMentionSelect?.(candidate);
        }}
      >
        <TriggerMenuInput
          ref={ref}
          render={<Textarea variant="ghost" autoResize />}
          value={composer.value}
          onChange={(e) => composer.onValueChange(e.target.value)}
          // While the mention list is open it owns the arrows, Enter, Tab and Escape.
          onKeyDown={(e) => {
            if (mentionListOpen || !composer.submitOnEnter) return;
            if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return;
            e.preventDefault();
            composer.submit();
          }}
          onPaste={(e) => {
            const files = Array.from(e.clipboardData.files);
            if (files.length === 0 || !composer.onFilesAdd) return;
            e.preventDefault();
            composer.onFilesAdd(files);
          }}
          placeholder={fieldLabel}
          aria-label={fieldLabel}
          disabled={composer.disabled || composer.submitting}
          className="max-h-40 min-h-10"
        />
        <TriggerMenuStatus className="sr-only">
          {(state) => (state.open ? labels.mentionResults(state.count) : null)}
        </TriggerMenuStatus>
        <TriggerMenuContent
          side={mentionPlacement === 'above' ? 'top' : 'bottom'}
          align="start"
          sideOffset={4}
          className="m-0 w-64 max-w-(--available-width) origin-(--transform-origin) overflow-hidden rounded-md border border-border bg-popover p-0 text-popover-foreground shadow-lg transition-[opacity,scale] duration-150 data-[starting-style]:scale-95 data-[starting-style]:opacity-0 data-[ending-style]:scale-95 data-[ending-style]:opacity-0 motion-reduce:transition-none"
        >
          <div className="flex items-center gap-1.5 border-b border-border bg-muted/50 px-2 py-1.5 text-xs text-muted-foreground">
            <AtSign aria-hidden className="h-3 w-3" />
            <span>{labels.mentionSomeone}</span>
          </div>
          <ScrollArea viewportClassName="max-h-[150px]">
            <TriggerMenuList aria-label={labels.mentionSomeone}>
              {(state) =>
                (state.items as TriggerMenuDataItem<string>[]).map((item) => {
                  const candidate = candidatesById.get(item.value);
                  if (!candidate) return null;
                  return (
                    <TriggerMenuItem
                      key={candidate.id}
                      value={candidate.id}
                      label={candidate.name}
                      className="flex w-full cursor-default items-center gap-2 px-2 py-1.5 text-start transition-colors data-[highlighted]:bg-accent"
                    >
                      <ActivityAvatar actor={candidate} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium text-foreground">{candidate.name}</div>
                        {candidate.subtitle ? (
                          <div className="truncate text-xs text-muted-foreground">{candidate.subtitle}</div>
                        ) : null}
                      </div>
                    </TriggerMenuItem>
                  );
                })
              }
            </TriggerMenuList>
          </ScrollArea>
        </TriggerMenuContent>
      </TriggerMenu>
      {children}
    </div>
  );
}

/** Row under the text, inside the field: an optional hint, extra actions, then the send button. */
export function ActivityComposerToolbar({ className, children }: PartProps) {
  return <div className={cn('mt-1 flex min-w-0 items-center justify-end gap-1', className)}>{children}</div>;
}

/** Short help at the start of the toolbar (e.g. "@ to mention · Enter to send"); hidden when narrow. */
export function ActivityComposerHint({ className, children }: PartProps) {
  return (
    <span
      className={cn(
        'me-auto hidden min-w-0 truncate text-xs text-muted-foreground @[18rem]/activity-composer:inline',
        className,
      )}
    >
      {children}
    </span>
  );
}

export interface ActivityComposerSubmitProps {
  /** Defaults to the `submit` label; icon-only (still named) when the composer is narrow. */
  label?: string;
  className?: string;
}

export function ActivityComposerSubmit({ label, className }: ActivityComposerSubmitProps) {
  const labels = useActivityLabels();
  const composer = useComposer('ActivityComposerSubmit');
  const text = label ?? labels.submit;
  return (
    <Button
      type="button"
      size="xs"
      onClick={composer.submit}
      disabled={!composer.canSubmit}
      aria-busy={composer.submitting || undefined}
      aria-label={text}
      className={cn('shadow-none @[14rem]/activity-composer:px-3', className)}
    >
      {composer.submitting ? <Loader2 aria-hidden className="animate-spin" /> : <Send aria-hidden />}
      <span className="hidden @[14rem]/activity-composer:inline">{text}</span>
    </Button>
  );
}

export interface ActivityComposerAttachProps {
  /** `accept` of the file input, e.g. the MIME types the host stores. */
  accept?: string;
  /** Defaults to the `attach` label. */
  label?: string;
  className?: string;
}

/** Paperclip button in the toolbar that opens the file chooser; files go to `onFilesAdd`. */
export function ActivityComposerAttach({ accept, label, className }: ActivityComposerAttachProps) {
  const labels = useActivityLabels();
  const composer = useComposer('ActivityComposerAttach');
  const input = useRef<HTMLInputElement>(null);
  const text = label ?? labels.attach;
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        onClick={() => input.current?.click()}
        disabled={!composer.onFilesAdd}
        aria-label={text}
        title={text}
        className={className}
      >
        <Paperclip aria-hidden />
      </Button>
      <input
        ref={input}
        type="file"
        disabled={!composer.onFilesAdd}
        multiple
        accept={accept}
        tabIndex={-1}
        aria-hidden
        className="sr-only"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = '';
          if (files.length > 0) composer.onFilesAdd?.(files);
        }}
      />
    </>
  );
}

/** The waiting attachments, inside the field above the toolbar. Wraps instead of scrolling. */
export function ActivityComposerAttachments({ className, children }: PartProps) {
  const labels = useActivityLabels();
  return (
    <ul aria-label={labels.attachments} className={cn('mt-1.5 flex flex-wrap gap-1.5', className)}>
      {children}
    </ul>
  );
}

export interface ActivityComposerAttachmentProps {
  name: string;
  /** Secondary line, e.g. the formatted size. */
  description?: ReactNode;
  /** Image thumbnail (object URL); otherwise `icon` is shown. */
  previewUrl?: string;
  icon?: ReactNode;
  /** 0–100 while uploading. */
  progress?: number;
  /** The upload failed; `description` should say why. */
  failed?: boolean;
  onRemove?: () => void;
  className?: string;
}

/** One waiting attachment: thumbnail or icon, name, size or progress, and a remove button. */
export function ActivityComposerAttachment({
  name,
  description,
  previewUrl,
  icon,
  progress,
  failed = false,
  onRemove,
  className,
}: ActivityComposerAttachmentProps) {
  const labels = useActivityLabels();
  const uploading = progress !== undefined && progress < 100 && !failed;
  return (
    <li className="min-w-0 max-w-full">
      <Attachment
        size="xs"
        state={failed ? 'error' : uploading ? 'uploading' : 'done'}
        className={cn('max-w-64', className)}
      >
        <AttachmentMedia variant={previewUrl ? 'image' : 'icon'}>
          {previewUrl ? <img src={previewUrl} alt="" /> : (icon ?? <FileText aria-hidden />)}
        </AttachmentMedia>
        <AttachmentContent>
          <AttachmentTitle>{name}</AttachmentTitle>
          {uploading ? (
            <Progress
              value={progress}
              aria-label={labels.attachmentUploading(Math.round(progress))}
              className="mt-1"
              trackClassName="h-1"
            />
          ) : failed ? (
            <AttachmentDescription>{description ?? labels.attachmentFailed}</AttachmentDescription>
          ) : description ? (
            <AttachmentDescription>{description}</AttachmentDescription>
          ) : null}
        </AttachmentContent>
        {onRemove ? (
          <AttachmentActions>
            <AttachmentAction aria-label={labels.removeAttachment(name)} onClick={onRemove}>
              <X />
            </AttachmentAction>
          </AttachmentActions>
        ) : null}
      </Attachment>
    </li>
  );
}
