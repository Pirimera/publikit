import { useId, type ReactNode } from 'react';
import { Download, FileText, ImageOff, Loader2 } from 'lucide-react';
import {
  Attachment,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
  AttachmentTrigger,
} from '@publikit/ui';
import { cn } from '@publikit/utils';
import { useActivityLabels } from './labels-context';

/**
 * Where an attachment's link stands: `ready` (has `href`), `loading` (link being fetched),
 * `uploading` (the comment is on its way), `failed` (the comment was not sent),
 * `unavailable` (no link could be made).
 */
export type ActivityAttachmentStatus = 'ready' | 'loading' | 'uploading' | 'failed' | 'unavailable';

interface PartProps {
  className?: string;
  children?: ReactNode;
}

/** The attachments of a comment, under its body. Images and files wrap together. */
export function ActivityCommentAttachments({ className, children }: PartProps) {
  const labels = useActivityLabels();
  return (
    <ul aria-label={labels.attachments} className={cn('mt-1.5 flex flex-wrap gap-1.5', className)}>
      {children}
    </ul>
  );
}

export interface ActivityCommentImageProps {
  name: string;
  /** The image URL once `status` is `ready`. */
  src?: string;
  status?: ActivityAttachmentStatus;
  /** Opens the image (e.g. a lightbox); without it the thumbnail links to `src` in a new tab. */
  onOpen?: () => void;
  className?: string;
}

/** A thumbnail of an attached image. */
export function ActivityCommentImage({ name, src, status = 'ready', onOpen, className }: ActivityCommentImageProps) {
  const labels = useActivityLabels();
  const descriptionId = useId();
  const ready = status === 'ready' && Boolean(src?.trim());
  const busy = status === 'loading' || status === 'uploading';
  const frame = 'flex size-24 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted';
  let content: ReactNode;
  if (ready) {
    content = <img src={src} alt="" loading="lazy" className="size-full object-cover" />;
  } else if (!busy) {
    content = (
      <span id={descriptionId} className="flex flex-col items-center gap-1 px-1 text-center text-[11px] text-muted-foreground">
        <ImageOff aria-hidden className="h-4 w-4" />
        {status === 'failed' ? labels.attachmentFailed : labels.attachmentUnavailable}
      </span>
    );
  } else {
    content = <Loader2 aria-hidden className="h-4 w-4 animate-spin text-muted-foreground" />;
  }

  const interactive = 'outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring';
  return (
    <li className={cn('shrink-0', className)}>
      {ready && onOpen ? (
        <button
          type="button"
          onClick={onOpen}
          aria-label={labels.openAttachment(name)}
          className={cn(frame, interactive, 'cursor-pointer')}
        >
          {content}
        </button>
      ) : ready ? (
        <a
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={labels.openAttachment(name)}
          className={cn(frame, interactive)}
        >
          {content}
        </a>
      ) : (
        <span role="img" aria-label={name} aria-describedby={busy ? undefined : descriptionId} aria-busy={busy || undefined} className={frame}>
          {content}
        </span>
      )}
    </li>
  );
}

export interface ActivityCommentFileProps {
  name: string;
  /** Opens or downloads the file once `status` is `ready`. */
  href?: string;
  status?: ActivityAttachmentStatus;
  /** Secondary line, e.g. the formatted size. */
  description?: ReactNode;
  /** Defaults to a document icon. */
  icon?: ReactNode;
  /** Extra actions at the end (e.g. "Save to Files"); keep them icon buttons with names. */
  children?: ReactNode;
  className?: string;
}

/** A row for an attached file: icon, name, size, opened by clicking the row. */
export function ActivityCommentFile({
  name,
  href,
  status = 'ready',
  description,
  icon,
  children,
  className,
}: ActivityCommentFileProps) {
  const labels = useActivityLabels();
  const ready = status === 'ready' && Boolean(href?.trim());
  const busy = status === 'loading' || status === 'uploading';
  const line =
    status === 'failed' ? labels.attachmentFailed : !ready && !busy ? labels.attachmentUnavailable : description;
  return (
    <li aria-busy={busy || undefined} className="min-w-0 max-w-full">
      <Attachment
        size="xs"
        state={
          !ready && !busy
            ? 'error'
            : status === 'uploading'
              ? 'uploading'
              : status === 'loading'
                ? 'processing'
                : 'done'
        }
        className={cn('max-w-72', className)}
      >
        <AttachmentMedia>{icon ?? <FileText aria-hidden />}</AttachmentMedia>
        <AttachmentContent>
          <AttachmentTitle>{name}</AttachmentTitle>
          {line ? <AttachmentDescription>{line}</AttachmentDescription> : null}
        </AttachmentContent>
        {ready ? (
          <AttachmentTrigger
            render={<a href={href} target="_blank" rel="noopener noreferrer" aria-label={labels.openAttachment(name)} />}
          />
        ) : null}
        <AttachmentActions className="gap-0.5 text-muted-foreground">
          {busy ? (
            <Loader2 aria-hidden className="size-3.5 animate-spin" />
          ) : ready ? (
            <Download aria-hidden className="size-3.5" />
          ) : null}
          {children}
        </AttachmentActions>
      </Attachment>
    </li>
  );
}
