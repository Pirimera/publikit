import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { Check, CircleAlert, Link, Loader2, RotateCw } from 'lucide-react';
import {
  Bubble,
  BubbleContent,
  Button,
  Message,
  MessageAvatar,
  MessageContent,
  MessageHeader,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@publikit/ui';
import { cn } from '@publikit/utils';
import { ActivityAvatar } from './activity-avatar';
import { ActivityEntryTime, ActivityEntryTitle } from './activity-timeline-entry';
import { useActivityLabels, type ActivityLabels } from './labels-context';
import type { ActivityActor } from './types';

interface PartProps {
  className?: string;
  children?: ReactNode;
}

/** Where a comment the viewer sent stands: stored, on its way, or not sent. */
export type ActivityDeliveryStatus = 'sent' | 'pending' | 'failed';

export interface ActivityCommentProps extends PartProps {
  /** Element id, so a link can scroll to the comment. */
  id?: string;
  /** Marks the comment a link or jump landed on. */
  highlighted?: boolean;
  /** `pending` dims the body and marks the row busy; pair it with `ActivityCommentStatus`. Default `sent`. */
  status?: ActivityDeliveryStatus;
}

/** One comment: avatar, then content (header, bubble, reactions, actions, thread toggle and thread). */
export function ActivityComment({ id, highlighted = false, status = 'sent', className, children }: ActivityCommentProps) {
  return (
    <Message
      id={id}
      highlighted={highlighted}
      data-status={status === 'sent' ? undefined : status}
      aria-busy={status === 'pending' || undefined}
      className={className}
    >
      {children}
    </Message>
  );
}

export function ActivityCommentAvatar({ actor, className }: { actor: ActivityActor; className?: string }) {
  return (
    <MessageAvatar className={cn('w-7 self-start', className)}>
      <ActivityAvatar actor={actor} />
    </MessageAvatar>
  );
}

export function ActivityCommentContent({ className, children }: PartProps) {
  return <MessageContent className={className}>{children}</MessageContent>;
}

export function ActivityCommentHeader({ className, children }: PartProps) {
  return (
    <MessageHeader className={cn('flex-wrap items-baseline gap-x-2 gap-y-0 px-0 font-normal', className)}>
      {children}
    </MessageHeader>
  );
}

/** Names the timeline entry. */
export function ActivityCommentAuthor({ className, children }: PartProps) {
  return (
    <ActivityEntryTitle className={cn('truncate text-sm font-semibold text-foreground', className)}>
      {children}
    </ActivityEntryTitle>
  );
}

export interface ActivityCommentTimeProps extends PartProps {
  /** Machine-readable timestamp (ISO 8601) behind the label. */
  dateTime?: string;
}

/** Describes the timeline entry. */
export function ActivityCommentTime({ dateTime, className, children }: ActivityCommentTimeProps) {
  return (
    <ActivityEntryTime dateTime={dateTime} className={className}>
      {children}
    </ActivityEntryTime>
  );
}

/** `(edited)` after the time; defaults to the `edited` label. */
export function ActivityCommentEdited({ className, children }: PartProps) {
  const labels = useActivityLabels();
  return <span className={className}>({children ?? labels.edited})</span>;
}

/** The comment text in a muted full-width bubble. */
export function ActivityCommentBody({ className, children }: PartProps) {
  return (
    <Bubble
      variant="muted"
      className="w-full max-w-full transition-opacity group-data-[status=pending]/message:opacity-60"
    >
      <BubbleContent className={cn('w-full', className)}>{children}</BubbleContent>
    </Bubble>
  );
}

export function ActivityCommentReactions({ className, children }: PartProps) {
  return <div className={cn('flex flex-wrap gap-1', className)}>{children}</div>;
}

/**
 * Buttons for one comment. With a mouse they float over the comment's top end corner, shown
 * on hover or focus, so they reserve no space; on touch they sit in a row under it.
 */
export function ActivityCommentActions({ className, children }: PartProps) {
  return (
    <div
      role="group"
      className={cn(
        'flex flex-wrap items-center gap-0.5 pointer-fine:absolute pointer-fine:-top-3 pointer-fine:end-1 pointer-fine:z-10 pointer-fine:rounded-md pointer-fine:border pointer-fine:border-border pointer-fine:bg-popover pointer-fine:p-0.5 pointer-fine:shadow-sm pointer-fine:opacity-0 pointer-fine:transition-opacity pointer-fine:group-hover/message:opacity-100 pointer-fine:group-focus-within/message:opacity-100 pointer-fine:has-[[data-open]]:opacity-100 pointer-fine:has-[[aria-expanded=true]]:opacity-100',
        className,
      )}
    >
      {children}
    </div>
  );
}

export interface ActivityCommentActionProps
  extends Omit<ComponentProps<typeof Button>, 'variant' | 'size' | 'children'> {
  icon: ReactNode;
  /** Names the button. Shown beside the icon on touch; a tooltip over the icon with a mouse. */
  label: string;
  /** Shows the action as on (e.g. the comment being replied to). */
  active?: boolean;
}

/**
 * A button for `ActivityCommentActions`. With a mouse the floating bar stays narrow, so only the
 * icon shows (the label is its tooltip and accessible name); on touch the label is written out.
 */
export function ActivityCommentAction({ icon, label, active = false, className, ...props }: ActivityCommentActionProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="compact"
            focusableWhenDisabled
            data-active={active ? '' : undefined}
            className={cn('max-w-full whitespace-normal text-muted-foreground pointer-fine:px-1.5', active && 'text-primary', className)}
            {...props}
          />
        }
      >
        {icon}
        <span className="pointer-fine:sr-only">{label}</span>
      </TooltipTrigger>
      <TooltipContent className="hidden px-2 py-1 text-xs pointer-fine:block">{label}</TooltipContent>
    </Tooltip>
  );
}

const COPIED_MS = 2000;

export interface ActivityCommentCopyLinkProps {
  /** Absolute link to the comment. */
  href: string;
  /** Clipboard refused (permission, insecure context). */
  onCopyError?: (error: unknown) => void;
}

/** `ActivityCommentAction` that copies `href`; confirms for a moment and announces it. */
export function ActivityCommentCopyLink(props: ActivityCommentCopyLinkProps) {
  return <CopyLinkAction key={props.href} {...props} />;
}

function CopyLinkAction({ href, onCopyError }: ActivityCommentCopyLinkProps) {
  const labels = useActivityLabels();
  const [copies, setCopies] = useState(0);
  const copied = copies > 0;

  useEffect(() => {
    if (!copies) return;
    const timer = setTimeout(() => setCopies(0), COPIED_MS);
    return () => clearTimeout(timer);
  }, [copies]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(href);
      setCopies((count) => count + 1);
    } catch (error) {
      setCopies(0);
      onCopyError?.(error);
    }
  };

  return (
    <>
      <ActivityCommentAction
        icon={copied ? <Check aria-hidden /> : <Link aria-hidden />}
        label={copied ? labels.linkCopied : labels.copyLink}
        onClick={() => void copy()}
      />
      <span role="status" className="sr-only">
        {copied ? labels.linkCopied : ''}
      </span>
    </>
  );
}

export interface ActivityCommentStatusProps {
  status: ActivityDeliveryStatus;
  /** Shown on `failed`: sends the same comment again. */
  onRetry?: () => void;
  /** Shown on `failed`: drops the unsent comment. */
  onDiscard?: () => void;
  className?: string;
}

function deliveryText(status: ActivityDeliveryStatus, labels: ActivityLabels): ReactNode {
  switch (status) {
    case 'sent':
      return null;
    case 'pending':
      return (
        <>
          <Loader2 aria-hidden className="size-3 animate-spin" />
          {labels.sending}
        </>
      );
    case 'failed':
      return (
        <>
          <CircleAlert aria-hidden className="size-3.5" />
          {labels.failed}
        </>
      );
    default: {
      const unhandled: never = status;
      return unhandled;
    }
  }
}

/**
 * Delivery line under a comment the viewer sent: "Sending…", or "Couldn't send" with Retry and
 * Discard. Keep it mounted from send to stored (same key) so screen readers hear the change;
 * once `sent` it takes no space.
 */
export function ActivityCommentStatus({ status, onRetry, onDiscard, className }: ActivityCommentStatusProps) {
  const labels = useActivityLabels();
  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-x-1 text-xs',
        status === 'failed' ? 'text-destructive' : 'text-muted-foreground',
        status === 'sent' && 'sr-only',
        className,
      )}
    >
      <span role="status" className="inline-flex items-center gap-1">
        {deliveryText(status, labels)}
      </span>
      {status === 'failed' && onRetry ? (
        <Button type="button" variant="ghost" size="compact" onClick={onRetry} className="text-destructive">
          <RotateCw aria-hidden />
          {labels.retry}
        </Button>
      ) : null}
      {status === 'failed' && onDiscard ? (
        <Button type="button" variant="ghost" size="compact" onClick={onDiscard} className="text-muted-foreground">
          {labels.discard}
        </Button>
      ) : null}
    </div>
  );
}
