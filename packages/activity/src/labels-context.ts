import { createContext, useContext } from 'react';

/** Every string the activity parts render. Each key has an English default. */
export interface ActivityLabels {
  /** Timeline heading and the list's accessible name. */
  title: string;
  filterAll: string;
  filterComments: string;
  filterActivity: string;
  /** Filter group accessible name. */
  filterLabel: string;
  emptyAll: string;
  emptyComments: string;
  emptyActivity: string;
  /** Announced while the first page loads. */
  loading: string;
  loadError: string;
  retry: string;
  /** Composer textarea placeholder and accessible name. */
  placeholder: string;
  /** Composer send button. */
  submit: string;
  /** Reply banner: "Replying to" before the author's name. */
  replyingTo: string;
  cancelReply: string;
  /** Mention list heading and accessible name. */
  mentionSomeone: string;
  /** Announced once typing pauses with the list open, e.g. "3 people". */
  mentionResults: (count: number) => string;
  /** Edit form textarea name. */
  editComment: string;
  save: string;
  cancel: string;
  /** Owner actions and the delete confirmation. */
  edit: string;
  delete: string;
  deleteTitle: string;
  deleteDescription: string;
  confirmDelete: string;
  /** Marker after the timestamp of an edited comment. */
  edited: string;
  /** Actor joiner in event rows: "Created by Ada". */
  by: string;
  /** Read before the old and new value of a field change: "from Draft to Review". */
  changedFrom: string;
  changedTo: string;
  /** Folded run of consecutive events, e.g. "4 more events". */
  hiddenEvents: (count: number) => string;
  /** Opens a folded run. */
  showEvents: string;
  /** Loads the page of comments before the oldest one shown. */
  loadOlder: string;
  /** Delivery line of a comment on its way. */
  sending: string;
  /** Delivery line of a comment that did not reach the server (next to `retry`). */
  failed: string;
  /** Drops a comment that was not sent. */
  discard: string;
  /** Comment action that copies a link to the comment. */
  copyLink: string;
  /** Shown (and announced) for a moment after the link is copied. */
  linkCopied: string;
  /** A link pointed at a comment that is not in the thread (deleted, or never there). */
  linkMissing: string;
  /** Opens a folded thread, e.g. "3 replies". */
  replies: (count: number) => string;
  /** Folds an open thread. */
  hideReplies: string;
  /** The replies of an open thread did not load (next to `retry`). */
  repliesError: string;
  /** Comment action that marks the thread done and folds it. */
  resolve: string;
  /** Opens a resolved thread again. */
  reopen: string;
  /** Marks a resolved comment that is shown. */
  resolved: string;
  /** Folded resolved thread, e.g. "Resolved by Ada". */
  resolvedBy: (name: string) => string;
  /** Shows a resolved thread without reopening it. */
  showResolved: string;
  /** Composer button that opens the file chooser. */
  attach: string;
  /** Accessible name of an attachment list. */
  attachments: string;
  /** Removes a waiting attachment, e.g. "Remove brief.pdf". */
  removeAttachment: (name: string) => string;
  /** Drop target shown while files are dragged over the composer. */
  dropFiles: string;
  /** Upload progress of a waiting attachment, e.g. "Uploading… 40%". */
  attachmentUploading: (percent: number) => string;
  /** A waiting attachment did not upload. */
  attachmentFailed: string;
  /** Opens an attachment, e.g. "Open brief.pdf". */
  openAttachment: (name: string) => string;
  /** No link could be made for an attachment (gone, or no access). */
  attachmentUnavailable: string;
  /** Names the presence stack, e.g. "Ada and Bo are viewing". */
  viewing: (names: readonly string[]) => string;
  /** Typing line, e.g. "Ada is typing…". */
  typing: (names: readonly string[]) => string;
}

const listNames = (names: readonly string[]) =>
  names.length <= 2 ? names.join(' and ') : `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`;

export const DEFAULT_ACTIVITY_LABELS: ActivityLabels = {
  title: 'Activity',
  filterAll: 'All',
  filterComments: 'Comments',
  filterActivity: 'Activity',
  filterLabel: 'Show',
  emptyAll: 'Nothing has happened yet.',
  emptyComments: 'No comments yet.',
  emptyActivity: 'No activity yet.',
  loading: 'Loading…',
  loadError: 'Could not load the activity.',
  retry: 'Try again',
  placeholder: 'Add a comment…',
  submit: 'Comment',
  replyingTo: 'Replying to',
  cancelReply: 'Cancel reply',
  mentionSomeone: 'Mention someone',
  mentionResults: (count) => (count === 1 ? '1 person' : `${count} people`),
  editComment: 'Edit comment',
  save: 'Save',
  cancel: 'Cancel',
  edit: 'Edit',
  delete: 'Delete',
  deleteTitle: 'Delete this comment?',
  deleteDescription: 'The comment is removed for everyone.',
  confirmDelete: 'Delete',
  edited: 'edited',
  by: 'by',
  changedFrom: 'from',
  changedTo: 'to',
  hiddenEvents: (count) => (count === 1 ? '1 more event' : `${count} more events`),
  showEvents: 'Show',
  loadOlder: 'Load older',
  sending: 'Sending…',
  failed: "Couldn't send",
  discard: 'Discard',
  copyLink: 'Copy link',
  linkCopied: 'Link copied',
  linkMissing: 'The linked comment is no longer here.',
  replies: (count) => (count === 1 ? '1 reply' : `${count} replies`),
  hideReplies: 'Hide replies',
  repliesError: "Couldn't load the replies.",
  resolve: 'Resolve',
  reopen: 'Reopen',
  resolved: 'Resolved',
  resolvedBy: (name) => `Resolved by ${name}`,
  showResolved: 'Show',
  attach: 'Attach files',
  attachments: 'Attachments',
  removeAttachment: (name) => `Remove ${name}`,
  dropFiles: 'Drop files to attach',
  attachmentUploading: (percent) => `Uploading… ${percent}%`,
  attachmentFailed: "Couldn't upload",
  openAttachment: (name) => `Open ${name}`,
  attachmentUnavailable: "Can't open this file",
  viewing: (names) => `${listNames(names)} ${names.length === 1 ? 'is' : 'are'} viewing`,
  typing: (names) =>
    names.length === 1
      ? `${names[0]} is typing…`
      : names.length === 2
        ? `${listNames(names)} are typing…`
        : 'Several people are typing…',
};

export const ActivityLabelsContext = createContext<ActivityLabels>(DEFAULT_ACTIVITY_LABELS);

/** Fills `labels` over `base`, skipping keys left undefined. */
export function mergeActivityLabels(
  base: ActivityLabels,
  labels: Partial<ActivityLabels> | undefined,
): ActivityLabels {
  if (!labels) return base;
  const merged: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(labels)) {
    if (value !== undefined) merged[key] = value;
  }
  return merged as unknown as ActivityLabels;
}

/** The labels from the nearest `ActivityLabelsProvider`, or the English defaults. */
export function useActivityLabels(): ActivityLabels {
  return useContext(ActivityLabelsContext);
}
