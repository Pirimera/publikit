import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { format } from 'date-fns';
import { Bell, Reply, UserPlus } from 'lucide-react';
import {
  ActivityAvatar,
  ActivityComment,
  ActivityCommentAttachments,
  ActivityCommentFile,
  ActivityCommentImage,
  ActivityCommentAction,
  ActivityCommentActions,
  ActivityCommentAuthor,
  ActivityCommentAvatar,
  ActivityCommentBody,
  ActivityCommentContent,
  ActivityCommentCopyLink,
  ActivityCommentEdited,
  ActivityCommentEditForm,
  ActivityCommentHeader,
  ActivityCommentOwnerActions,
  ActivityCommentReactions,
  ActivityCommentResolve,
  ActivityCommentResolved,
  ActivityCommentResolvedMark,
  ActivityCommentStatus,
  ActivityCommentThread,
  ActivityCommentThreadError,
  ActivityCommentThreadToggle,
  ActivityCommentTime,
  ActivityComposer,
  ActivityComposerAttach,
  ActivityComposerAttachment,
  ActivityComposerAttachments,
  ActivityComposerAvatar,
  ActivityComposerField,
  ActivityComposerHint,
  ActivityComposerReply,
  ActivityComposerSubmit,
  ActivityComposerToolbar,
  ActivityEventItem,
  ActivityEventRun,
  ActivityLabelsProvider,
  ActivityPresence,
  ActivityTimeline,
  ActivityTimelineBody,
  ActivityTimelineDay,
  ActivityTimelineEmpty,
  ActivityTimelineEntry,
  ActivityTimelineError,
  ActivityTimelineLinkMissing,
  ActivityTimelineFilters,
  ActivityTimelineFooter,
  ActivityTimelineHeader,
  ActivityTimelineList,
  ActivityTimelineLoading,
  ActivityTimelineLoadMore,
  ActivityTimelineTitle,
  ActivityTypingIndicator,
  buildActivityTimelineRows,
  formatActivityDay,
  type ActivityActor,
  type ActivityAttachmentStatus,
  type ActivityDeliveryStatus,
  type ActivityEventTone,
  type ActivityLabels,
  type ActivityMentionCandidate,
  type ActivityTimelineFilter,
  type ActivityTimelineOrder,
} from '@publikit/activity';
import { Button, LiveTimestamp, ReactionChips, ReactionPicker, type Reaction } from '@publikit/ui';
import { defineDemo, placeholderImage, usePreviewEnv } from '../../kit';

const MAYA: ActivityActor = { name: 'Maya Keller', initials: 'MK', avatarUrl: placeholderImage(56, 56, 'MK', 280) };
const JONAS: ActivityActor = { name: 'Jonas Weber', initials: 'JW' };
const AYLIN: ActivityActor = { name: 'Aylin Demir' };

const PEOPLE: ActivityMentionCandidate[] = [
  { id: 'maya', name: 'Maya Keller', initials: 'MK', subtitle: 'Editor', avatarUrl: placeholderImage(40, 40, 'MK', 280) },
  { id: 'jonas', name: 'Jonas Weber', initials: 'JW', subtitle: 'Designer' },
  { id: 'aylin', name: 'Aylin Demir', subtitle: 'Legal' },
  { id: 'omar', name: 'Omar Haddad', initials: 'OH' },
];

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const TONES: ActivityEventTone[] = ['create', 'change', 'status', 'publish', 'danger', 'neutral'];

interface DemoAttachment {
  id: string;
  name: string;
  size: number;
  /** Image URL; files have none. */
  src?: string;
}

const sizeLabel = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

function toDemoAttachments(files: File[]): DemoAttachment[] {
  return files.map((file) => ({
    id: crypto.randomUUID(),
    name: file.name,
    size: file.size,
    src: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined,
  }));
}

function CommentAttachments({ attachments, status }: { attachments: DemoAttachment[]; status?: ActivityDeliveryStatus }) {
  const linkStatus: ActivityAttachmentStatus = status === 'pending' ? 'uploading' : status === 'failed' ? 'failed' : 'ready';
  return (
    <ActivityCommentAttachments>
      {attachments.map((attachment) =>
        attachment.src && linkStatus === 'ready' ? (
          <ActivityCommentImage key={attachment.id} name={attachment.name} src={attachment.src} />
        ) : (
          <ActivityCommentFile
            key={attachment.id}
            name={attachment.name}
            href={linkStatus === 'ready' ? '#' : undefined}
            status={linkStatus}
            description={sizeLabel(attachment.size)}
          />
        ),
      )}
    </ActivityCommentAttachments>
  );
}

interface CommentEntry {
  kind: 'comment';
  id: string;
  actor: ActivityActor;
  at: number;
  body: string;
  mine?: boolean;
  /** Set on a comment sent in this session. */
  status?: ActivityDeliveryStatus;
  edited?: boolean;
  /** Who resolved the thread; unset while it is open. */
  resolvedBy?: string;
  reactions: Reaction[];
  attachments?: DemoAttachment[];
  replies?: Array<{ id: string; actor: ActivityActor; at: number; body: string; attachments?: DemoAttachment[] }>;
}

interface EventEntry {
  kind: 'event';
  id: string;
  action: string;
  actorName?: string;
  at: number;
  tone: ActivityEventTone;
  from?: string;
  to?: string;
}

type Entry = CommentEntry | EventEntry;

function olderSeed(now: number): Entry[] {
  return [
    { kind: 'event', id: 'o1', action: 'Created', actorName: 'Maya Keller', at: now - 5 * DAY, tone: 'create' },
    {
      kind: 'comment',
      id: 'o2',
      actor: JONAS,
      at: now - 5 * DAY + 2 * HOUR,
      body: 'I will need the final headline before I start on the layout.',
      reactions: [],
    },
  ];
}

function seed(now: number): Entry[] {
  return [
    { kind: 'event', id: 'e1', action: 'Changed assignee', actorName: 'Maya Keller', at: now - 26 * HOUR, tone: 'change', from: 'Maya Keller', to: 'Jonas Weber' },
    { kind: 'event', id: 'e1b', action: 'Changed priority', actorName: 'Maya Keller', at: now - 26 * HOUR + MINUTE, tone: 'change', from: 'Low', to: 'High' },
    { kind: 'event', id: 'e1c', action: 'Set due date to Friday', actorName: 'Maya Keller', at: now - 26 * HOUR + 2 * MINUTE, tone: 'change' },
    {
      kind: 'comment',
      id: 'c0',
      actor: AYLIN,
      at: now - 6 * HOUR,
      body: 'Is the embargo until Friday or Monday?',
      reactions: [],
      resolvedBy: 'Maya Keller',
      replies: [{ id: 'r0', actor: MAYA, at: now - 6 * HOUR + 10 * MINUTE, body: 'Friday, 9:00.' }],
    },
    {
      kind: 'comment',
      id: 'c1',
      actor: MAYA,
      at: now - 5 * HOUR,
      body: 'First draft is in. Jonas, can you look at the hero image before legal reviews the copy?',
      reactions: [
        { emoji: '👍', count: 2, users: ['Jonas Weber', 'Aylin Demir'] },
        { emoji: '🎉', count: 1, users: ['You'], active: true },
      ],
      attachments: [
        { id: 'a1', name: 'hero-crop.png', size: 482_000, src: placeholderImage(192, 192, 'Hero', 200) },
        { id: 'a2', name: 'legal-notes.pdf', size: 128_000 },
      ],
      replies: [{ id: 'r1', actor: JONAS, at: now - 4 * HOUR, body: 'On it, I will have a new crop by noon.' }],
    },
    { kind: 'event', id: 'e2', action: 'Changed status', actorName: 'Jonas Weber', at: now - 3 * HOUR, tone: 'status', from: 'Draft', to: 'In review' },
    {
      kind: 'comment',
      id: 'c2',
      actor: AYLIN,
      at: now - 40 * MINUTE,
      body: 'Two sentences in the third paragraph need a source. I marked them.',
      mine: true,
      edited: true,
      reactions: [],
    },
    { kind: 'event', id: 'e3', action: 'Published', at: now - 5 * MINUTE, tone: 'publish' },
  ];
}

function When({ at }: { at: number }) {
  const { dateLocale } = usePreviewEnv();
  return <LiveTimestamp date={new Date(at)} locale={dateLocale} formatAbsolute={(date) => format(date, 'PPPp', { locale: dateLocale })} />;
}

const isoAt = (at: number) => new Date(at).toISOString();

function toggleReaction(reactions: Reaction[], emoji: string): Reaction[] {
  const existing = reactions.find((reaction) => reaction.emoji === emoji);
  if (!existing) {
    return [...reactions, { emoji, count: 1, users: ['You'], active: true }];
  }
  return reactions
    .map((reaction) =>
      reaction.emoji === emoji
        ? { ...reaction, active: !reaction.active, count: reaction.count + (reaction.active ? -1 : 1) }
        : reaction,
    )
    .filter((reaction) => reaction.count > 0);
}

function Thread({ layout }: { layout: 'sidebar' | 'inline' }) {
  const threadId = useId();
  const { locale } = usePreviewEnv();
  const order: ActivityTimelineOrder = layout === 'sidebar' ? 'oldest-first' : 'newest-first';
  const [entries, setEntries] = useState<Entry[]>(() => seed(Date.now()));
  const [older, setOlder] = useState<'hidden' | 'loading' | 'loaded'>('hidden');
  const [expandedRuns, setExpandedRuns] = useState<ReadonlySet<string>>(() => new Set());
  const [filter, setFilter] = useState<ActivityTimelineFilter>('all');
  const [draft, setDraft] = useState('');
  const [files, setFiles] = useState<DemoAttachment[]>([]);
  const [replyTo, setReplyTo] = useState<CommentEntry | null>(null);
  const [openThreads, setOpenThreads] = useState<ReadonlySet<string>>(() => new Set());
  const [shownResolved, setShownResolved] = useState<ReadonlySet<string>>(() => new Set());
  // Keep previews alive when an attachment moves from the composer into a comment.
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const urls = previews.current;
    return () => {
      for (const url of urls) URL.revokeObjectURL(url);
      urls.clear();
    };
  }, []);
  function addFiles(added: File[]) {
    const attachments = toDemoAttachments(added);
    for (const file of attachments) if (file.src) previews.current.add(file.src);
    setFiles((current) => [...current, ...attachments]);
  }
  function release(file: DemoAttachment) {
    if (file.src && previews.current.delete(file.src)) URL.revokeObjectURL(file.src);
  }
  function removeComment(entry: CommentEntry) {
    entry.attachments?.forEach(release);
    entry.replies?.forEach((reply) => reply.attachments?.forEach(release));
    if (replyTo?.id === entry.id) setReplyTo(null);
    setEntries((current) => current.filter((item) => item.id !== entry.id));
  }
  // Jonas types for a while every few seconds.
  const [jonasTyping, setJonasTyping] = useState(false);
  useEffect(() => {
    const timer = window.setInterval(() => setJonasTyping((typing) => !typing), 4_000);
    return () => window.clearInterval(timer);
  }, []);
  const loadOlder = () => {
    setOlder('loading');
    window.setTimeout(() => {
      setEntries((current) => [...olderSeed(Date.now()), ...current]);
      setOlder('loaded');
    }, 600);
  };

  const filtered = entries.filter(
    (entry) => filter === 'all' || (filter === 'comments' ? entry.kind === 'comment' : entry.kind === 'event'),
  );
  const visible = order === 'oldest-first' ? filtered : [...filtered].reverse();
  const rows = buildActivityTimelineRows(visible, {
    getId: (entry) => entry.id,
    getDate: (entry) => new Date(entry.at),
    isEvent: (entry) => entry.kind === 'event',
    expanded: expandedRuns,
  });
  const loadMore =
    older === 'loaded' ? null : <ActivityTimelineLoadMore onLoad={loadOlder} loading={older === 'loading'} />;
  const commentCount = entries.filter((entry) => entry.kind === 'comment').length;
  const counts = { all: entries.length, comments: commentCount, activity: entries.length - commentCount };

  const updateComment = (id: string, change: (comment: CommentEntry) => CommentEntry) =>
    setEntries((current) => current.map((entry) => (entry.kind === 'comment' && entry.id === id ? change(entry) : entry)));

  const toggleIn = (set: ReadonlySet<string>, id: string, on: boolean) => {
    const next = new Set(set);
    if (on) next.add(id);
    else next.delete(id);
    return next;
  };
  const openThread = (id: string, open: boolean) => setOpenThreads((current) => toggleIn(current, id, open));
  // Resolving folds the thread; reopening leaves it shown.
  const setResolved = (id: string, resolved: boolean) => {
    updateComment(id, (comment) => ({ ...comment, resolvedBy: resolved ? AYLIN.name : undefined }));
    setShownResolved((current) => toggleIn(current, id, !resolved));
  };
  const [editing, setEditing] = useState<{ id: string; value: string } | null>(null);

  // A comment that mentions "fail" does not get through the first time.
  const deliver = (id: string, body: string, retrying = false) => {
    window.setTimeout(() => {
      const failed = !retrying && body.toLowerCase().includes('fail');
      updateComment(id, (comment) => ({ ...comment, status: failed ? 'failed' : 'sent' }));
    }, 900);
  };

  const send = () => {
    const body = draft.trim();
    const at = Date.now();
    if (replyTo) {
      // A reply reopens a resolved thread.
      updateComment(replyTo.id, (comment) => ({
        ...comment,
        resolvedBy: undefined,
        replies: [...(comment.replies ?? []), { id: `r${at}`, actor: AYLIN, at, body, attachments: files }],
      }));
      openThread(replyTo.id, true);
    } else {
      const id = `c${at}`;
      setEntries((current) => [
        ...current,
        { kind: 'comment', id, actor: AYLIN, at, body, mine: true, status: 'pending', reactions: [], attachments: files },
      ]);
      deliver(id, body);
    }
    setDraft('');
    setFiles([]);
    setReplyTo(null);
  };

  const composer = (
    <>
    <ActivityTypingIndicator names={jonasTyping ? [JONAS.name] : []} />
    <ActivityComposer
      value={draft}
      onValueChange={setDraft}
      onSubmit={send}
      hasAttachments={files.length > 0}
      onFilesAdd={addFiles}
    >
      {replyTo ? (
        <ActivityComposerReply authorName={replyTo.actor.name} onCancel={() => setReplyTo(null)}>
          {replyTo.body}
        </ActivityComposerReply>
      ) : null}
      <ActivityComposerAvatar actor={AYLIN} />
      <ActivityComposerField mentionCandidates={PEOPLE}>
        {files.length > 0 ? (
          <ActivityComposerAttachments>
            {files.map((file) => (
              <ActivityComposerAttachment
                key={file.id}
                name={file.name}
                previewUrl={file.src}
                description={sizeLabel(file.size)}
                onRemove={() => {
                  release(file);
                  setFiles((current) => current.filter((item) => item.id !== file.id));
                }}
              />
            ))}
          </ActivityComposerAttachments>
        ) : null}
        <ActivityComposerToolbar>
          <ActivityComposerHint>@ to mention · Enter to send</ActivityComposerHint>
          <ActivityComposerAttach />
          <ActivityComposerSubmit label={replyTo ? 'Reply' : 'Send'} />
        </ActivityComposerToolbar>
      </ActivityComposerField>
    </ActivityComposer>
    </>
  );

  const renderComment = (entry: CommentEntry) => {
    const isEditing = editing?.id === entry.id;
    const stored = entry.status === undefined || entry.status === 'sent';
    if (entry.resolvedBy && !shownResolved.has(entry.id)) {
      return (
        <ActivityCommentResolved
          resolvedBy={entry.resolvedBy}
          onShow={() => setShownResolved((current) => toggleIn(current, entry.id, true))}
          onReopen={() => setResolved(entry.id, false)}
        >
          {entry.body}
        </ActivityCommentResolved>
      );
    }
    const replyCount = entry.replies?.length ?? 0;
    const threadOpen = openThreads.has(entry.id);
    return (
      <ActivityComment id={`${threadId}-comment-${entry.id}`} status={entry.status}>
        <ActivityCommentAvatar actor={entry.actor} />
        <ActivityCommentContent>
          <ActivityCommentHeader>
            <ActivityCommentAuthor>{entry.actor.name}</ActivityCommentAuthor>
            <ActivityCommentTime dateTime={isoAt(entry.at)}>
              <When at={entry.at} />
            </ActivityCommentTime>
            {entry.edited ? <ActivityCommentEdited /> : null}
            {entry.resolvedBy ? <ActivityCommentResolvedMark /> : null}
          </ActivityCommentHeader>
          {isEditing ? (
            <ActivityCommentEditForm
              value={editing.value}
              onValueChange={(value) => setEditing({ id: entry.id, value })}
              onSave={() => {
                updateComment(entry.id, (comment) => ({ ...comment, body: editing.value.trim(), edited: true }));
                setEditing(null);
              }}
              onCancel={() => setEditing(null)}
            />
          ) : (
            <>
              {entry.body ? <ActivityCommentBody>{entry.body}</ActivityCommentBody> : null}
              {entry.attachments?.length ? <CommentAttachments attachments={entry.attachments} status={entry.status} /> : null}
            </>
          )}
          {entry.status ? (
            <ActivityCommentStatus
              status={entry.status}
              onRetry={() => {
                updateComment(entry.id, (comment) => ({ ...comment, status: 'pending' }));
                deliver(entry.id, entry.body, true);
              }}
              onDiscard={() => removeComment(entry)}
            />
          ) : null}
          {stored && entry.reactions.length > 0 ? (
            <ActivityCommentReactions>
              <ReactionChips
                reactions={entry.reactions}
                onToggle={(emoji) =>
                  updateComment(entry.id, (comment) => ({ ...comment, reactions: toggleReaction(comment.reactions, emoji) }))
                }
              />
            </ActivityCommentReactions>
          ) : null}
          {isEditing || !stored ? null : (
            <ActivityCommentActions>
              <ReactionPicker
                onPick={(emoji) =>
                  updateComment(entry.id, (comment) => ({ ...comment, reactions: toggleReaction(comment.reactions, emoji) }))
                }
              />
              <ActivityCommentAction
                icon={<Reply aria-hidden />}
                label="Reply"
                active={replyTo?.id === entry.id}
                onClick={() => {
                  setReplyTo(entry);
                  openThread(entry.id, true);
                }}
              />
              <ActivityCommentResolve resolved={Boolean(entry.resolvedBy)} onToggle={() => setResolved(entry.id, !entry.resolvedBy)} />
              <ActivityCommentCopyLink href={commentHref(entry.id)} />
              {entry.mine ? (
                <ActivityCommentOwnerActions
                  onEdit={() => setEditing({ id: entry.id, value: entry.body })}
                  onDelete={() => removeComment(entry)}
                />
              ) : null}
            </ActivityCommentActions>
          )}
          {replyCount > 0 ? (
            <ActivityCommentThreadToggle
              count={replyCount}
              expanded={threadOpen}
              onToggle={() => openThread(entry.id, !threadOpen)}
              controls={`${threadId}-thread-${entry.id}`}
            />
          ) : null}
          {threadOpen && entry.replies?.length ? (
            <ActivityCommentThread id={`${threadId}-thread-${entry.id}`}>
              {entry.replies.map((reply) => (
                <ActivityComment key={reply.id}>
                  <ActivityCommentAvatar actor={reply.actor} />
                  <ActivityCommentContent>
                    <ActivityCommentHeader>
                      <ActivityCommentAuthor>{reply.actor.name}</ActivityCommentAuthor>
                      <ActivityCommentTime dateTime={isoAt(reply.at)}>
                        <When at={reply.at} />
                      </ActivityCommentTime>
                    </ActivityCommentHeader>
                    {reply.body ? <ActivityCommentBody>{reply.body}</ActivityCommentBody> : null}
                    {reply.attachments?.length ? <CommentAttachments attachments={reply.attachments} /> : null}
                  </ActivityCommentContent>
                </ActivityComment>
              ))}
            </ActivityCommentThread>
          ) : null}
        </ActivityCommentContent>
      </ActivityComment>
    );
  };

  const renderEvent = (entry: EventEntry) => (
    <ActivityEventItem
      action={entry.action}
      actorName={entry.actorName}
      time={<When at={entry.at} />}
      dateTime={isoAt(entry.at)}
      tone={entry.tone}
      from={entry.from}
      to={entry.to}
    />
  );

  return (
    <ActivityTimeline layout={layout} order={order}>
      <ActivityTimelineHeader>
        <ActivityTimelineTitle />
        <ActivityPresence actors={[MAYA, JONAS]} />
        <ActivityTimelineFilters value={filter} onValueChange={setFilter} counts={counts} />
        <Button variant="ghost" size="xs">
          <Bell />
          Watch
        </Button>
      </ActivityTimelineHeader>
      {layout === 'inline' ? composer : null}
      <ActivityTimelineBody>
        {visible.length === 0 ? (
          <ActivityTimelineEmpty filter={filter} />
        ) : (
          <>
            {order === 'oldest-first' ? loadMore : null}
            <ActivityTimelineList>
              {rows.map((row) => (
                <ActivityTimelineEntry key={row.key}>
                  {row.dayStart ? <ActivityTimelineDay>{formatActivityDay(row.date, locale)}</ActivityTimelineDay> : null}
                  {row.kind === 'run' ? (
                    <ActivityEventRun
                      count={row.items.length}
                      actors={[...new Set(row.items.map((entry) => (entry.kind === 'event' ? entry.actorName : entry.actor.name)))].join(', ')}
                      onExpand={() => setExpandedRuns((current) => new Set(current).add(row.key))}
                    />
                  ) : row.item.kind === 'event' ? (
                    renderEvent(row.item)
                  ) : (
                    renderComment(row.item)
                  )}
                </ActivityTimelineEntry>
              ))}
            </ActivityTimelineList>
            {order === 'newest-first' ? loadMore : null}
          </>
        )}
      </ActivityTimelineBody>
      {layout === 'sidebar' ? <ActivityTimelineFooter>{composer}</ActivityTimelineFooter> : null}
    </ActivityTimeline>
  );
}

function Sidebar() {
  return (
    <div className="h-[600px] w-full max-w-80 overflow-hidden rounded-lg border border-border">
      <Thread layout="sidebar" />
    </div>
  );
}

function Inline() {
  return (
    <div className="max-w-xl">
      <Thread layout="inline" />
    </div>
  );
}

function Frame({ children }: { children: ReactNode }) {
  return <div className="h-64 overflow-hidden rounded-lg border border-border">{children}</div>;
}

function commentHref(id: string) {
  return `${window.location.origin}${window.location.pathname}?comment=${id}`;
}

function LinkedComment() {
  const [highlighted, setHighlighted] = useState(true);
  const [at] = useState(() => Date.now() - 12 * MINUTE);
  return (
    <div className="max-w-md space-y-3">
      <ActivityComment id="demo-linked" highlighted={highlighted}>
        <ActivityCommentAvatar actor={JONAS} />
        <ActivityCommentContent>
          <ActivityCommentHeader>
            <ActivityCommentAuthor>{JONAS.name}</ActivityCommentAuthor>
            <ActivityCommentTime dateTime={isoAt(at)}>
              <When at={at} />
            </ActivityCommentTime>
          </ActivityCommentHeader>
          <ActivityCommentBody>The figures in the second table are from last year.</ActivityCommentBody>
          <ActivityCommentActions>
            <ActivityCommentCopyLink href={commentHref('linked')} />
          </ActivityCommentActions>
        </ActivityCommentContent>
      </ActivityComment>
      <Button size="sm" variant="outline" onClick={() => setHighlighted((on) => !on)}>
        {highlighted ? 'Fade the highlight' : 'Highlight again'}
      </Button>
    </div>
  );
}

function States() {
  const [filter, setFilter] = useState<ActivityTimelineFilter>('comments');
  const header = (
    <ActivityTimelineHeader>
      <ActivityTimelineTitle count={0} />
      <ActivityTimelineFilters value={filter} onValueChange={setFilter} />
    </ActivityTimelineHeader>
  );
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <Frame>
        <ActivityTimeline>
          {header}
          <ActivityTimelineBody>
            <ActivityTimelineEmpty filter={filter} />
          </ActivityTimelineBody>
        </ActivityTimeline>
      </Frame>
      <Frame>
        <ActivityTimeline>
          {header}
          <ActivityTimelineBody>
            <ActivityTimelineLoading />
          </ActivityTimelineBody>
        </ActivityTimeline>
      </Frame>
      <Frame>
        <ActivityTimeline>
          {header}
          <ActivityTimelineBody>
            <ActivityTimelineError onRetry={() => undefined} />
          </ActivityTimelineBody>
        </ActivityTimeline>
      </Frame>
      <Frame>
        <ActivityTimeline>
          {header}
          <ActivityTimelineBody>
            <ActivityTimelineLinkMissing />
          </ActivityTimelineBody>
        </ActivityTimeline>
      </Frame>
      <Frame>
        <ActivityTimeline>
          {header}
          <ActivityTimelineBody>
            <ActivityCommentThreadToggle count={2} expanded onToggle={() => undefined} controls="demo-thread-failed" />
            <ActivityCommentThread id="demo-thread-failed">
              <ActivityCommentThreadError onRetry={() => undefined} />
            </ActivityCommentThread>
          </ActivityTimelineBody>
        </ActivityTimeline>
      </Frame>
    </div>
  );
}

const TURKISH_LABELS: Partial<ActivityLabels> = {
  title: 'Etkinlik',
  filterAll: 'Tümü',
  filterComments: 'Yorumlar',
  filterActivity: 'Olaylar',
  emptyComments: 'Henüz yorum yok.',
  placeholder: 'Yorum ekle…',
  submit: 'Yorum yap',
  replyingTo: 'Yanıtlanan:',
  cancelReply: 'Yanıtı iptal et',
  mentionSomeone: 'Birinden bahset',
  mentionResults: (count: number) => `${count} kişi`,
  replies: (count: number) => `${count} yanıt`,
  hideReplies: 'Yanıtları gizle',
  resolvedBy: (name: string) => `${name} çözdü`,
  attach: 'Dosya ekle',
  attachments: 'Ekler',
  removeAttachment: (name: string) => `${name} dosyasını kaldır`,
  dropFiles: 'Eklemek için dosyaları bırakın',
  viewing: (names) => `${names.join(', ')} görüntülüyor`,
  typing: (names) => (names.length > 2 ? 'Birkaç kişi yazıyor…' : `${names.join(' ve ')} yazıyor…`),
};

function ProvidedLabels() {
  const [value, setValue] = useState('');
  return (
    <ActivityLabelsProvider labels={TURKISH_LABELS}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-border">
          <ActivityTimeline layout="inline">
            <ActivityTimelineHeader>
              <ActivityTimelineTitle count={0} />
              <ActivityTimelineFilters value="comments" onValueChange={() => undefined} />
            </ActivityTimelineHeader>
            <ActivityTimelineEmpty filter="comments" />
          </ActivityTimeline>
        </div>
        <div className="rounded-lg border border-border">
          <ActivityComposer value={value} onValueChange={setValue} onSubmit={() => setValue('')}>
            <ActivityComposerReply authorName="Maya Keller" onCancel={() => undefined}>
              First draft is in.
            </ActivityComposerReply>
            <ActivityComposerField mentionCandidates={PEOPLE}>
              <ActivityComposerToolbar>
                <ActivityComposerSubmit />
              </ActivityComposerToolbar>
            </ActivityComposerField>
          </ActivityComposer>
        </div>
      </div>
    </ActivityLabelsProvider>
  );
}

function EventTones() {
  const [now] = useState(() => Date.now());
  return (
    <div className="max-w-sm">
      <ActivityTimelineList>
        {TONES.map((tone, index) => {
          const at = now - (index + 1) * HOUR;
          return (
            <ActivityTimelineEntry key={tone}>
              <ActivityEventItem
                action={`Tone: ${tone}`}
                actorName="Maya Keller"
                time={<When at={at} />}
                dateTime={isoAt(at)}
                tone={tone}
              />
            </ActivityTimelineEntry>
          );
        })}
        <ActivityTimelineEntry>
          <ActivityEventItem
            action="Changed priority"
            actorName="Maya Keller"
            time={<When at={now - 7 * HOUR} />}
            dateTime={isoAt(now - 7 * HOUR)}
            tone="change"
            from="Low"
            to="High"
          />
        </ActivityTimelineEntry>
        <ActivityTimelineEntry>
          <ActivityEventItem
            action="Assigned to Jonas Weber"
            actorName="Maya Keller"
            time={<When at={now - 8 * HOUR} />}
            dateTime={isoAt(now - 8 * HOUR)}
            tone="change"
            icon={<UserPlus />}
          />
        </ActivityTimelineEntry>
        <ActivityTimelineEntry>
          <ActivityEventItem
            action="Imported from the old system"
            time={<When at={now - 30 * DAY} />}
            dateTime={isoAt(now - 30 * DAY)}
          />
        </ActivityTimelineEntry>
      </ActivityTimelineList>
    </div>
  );
}

function Avatars() {
  return (
    <div className="flex items-center gap-3">
      <ActivityAvatar actor={MAYA} />
      <ActivityAvatar actor={JONAS} />
      <ActivityAvatar actor={AYLIN} />
      <ActivityAvatar actor={{ name: '' }} />
      <ActivityAvatar actor={MAYA} size="sm" />
      <ActivityAvatar actor={AYLIN} size="sm" />
    </div>
  );
}

function ComposerStates() {
  const [value, setValue] = useState('');
  const [mentioned, setMentioned] = useState('nobody');
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="rounded-lg border border-border">
        <ActivityComposer value={value} onValueChange={setValue} onSubmit={() => setValue('')}>
          <ActivityComposerField
            placeholder="Type @ to mention someone"
            mentionCandidates={PEOPLE}
            mentionPlacement="below"
            onMentionSelect={(candidate) => setMentioned(candidate.name)}
          >
            <ActivityComposerToolbar>
              <ActivityComposerHint>{`Last mention: ${mentioned}`}</ActivityComposerHint>
              <ActivityComposerSubmit />
            </ActivityComposerToolbar>
          </ActivityComposerField>
        </ActivityComposer>
      </div>
      <div className="rounded-lg border border-border">
        <ActivityComposer value="Sending…" onValueChange={() => undefined} onSubmit={() => undefined} submitting>
          <ActivityComposerAvatar actor={MAYA} />
          <ActivityComposerField>
            <ActivityComposerToolbar>
              <ActivityComposerSubmit label="Send" />
            </ActivityComposerToolbar>
          </ActivityComposerField>
        </ActivityComposer>
      </div>
      <div className="rounded-lg border border-border">
        <ActivityComposer value="" onValueChange={() => undefined} onSubmit={() => undefined} disabled>
          <ActivityComposerField placeholder="Comments are closed">
            <ActivityComposerToolbar>
              <ActivityComposerSubmit label="Send" />
            </ActivityComposerToolbar>
          </ActivityComposerField>
        </ActivityComposer>
      </div>
      <div className="rounded-lg border border-border">
        <ActivityComposer value="" onValueChange={() => undefined} onSubmit={() => undefined} hasAttachments onFilesAdd={() => undefined}>
          <ActivityComposerField placeholder="Attachments waiting">
            <ActivityComposerAttachments>
              <ActivityComposerAttachment name="cover.png" previewUrl={placeholderImage(80, 80, 'C', 30)} description="320 KB" onRemove={() => undefined} />
              <ActivityComposerAttachment name="interview-transcript.docx" progress={40} onRemove={() => undefined} />
              <ActivityComposerAttachment name="raw-footage.mov" failed onRemove={() => undefined} />
            </ActivityComposerAttachments>
            <ActivityComposerToolbar>
              <ActivityComposerAttach />
              <ActivityComposerSubmit label="Send" />
            </ActivityComposerToolbar>
          </ActivityComposerField>
        </ActivityComposer>
      </div>
      <div className="w-44 rounded-lg border border-border">
        <ActivityComposer value="Narrow" onValueChange={() => undefined} onSubmit={() => undefined}>
          <ActivityComposerAvatar actor={AYLIN} />
          <ActivityComposerField placeholder="Narrow container">
            <ActivityComposerToolbar>
              <ActivityComposerHint>Hidden when narrow</ActivityComposerHint>
              <ActivityComposerSubmit label="Send" />
            </ActivityComposerToolbar>
          </ActivityComposerField>
        </ActivityComposer>
      </div>
    </div>
  );
}

const OMAR: ActivityActor = { name: 'Omar Haddad', initials: 'OH' };
const LENA: ActivityActor = { name: 'Lena Fischer' };

function PresenceAndTyping() {
  const groups: { label: string; actors: ActivityActor[] }[] = [
    { label: 'One other', actors: [MAYA] },
    { label: 'Three others', actors: [MAYA, JONAS, AYLIN] },
    { label: 'Five others (max 3)', actors: [MAYA, JONAS, AYLIN, OMAR, LENA] },
  ];
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="space-y-3">
        {groups.map((group) => (
          <div key={group.label} className="flex items-center justify-between gap-3 rounded-lg border border-border px-4 py-2.5">
            <span className="text-sm text-muted-foreground">{group.label}</span>
            <ActivityPresence actors={group.actors} />
          </div>
        ))}
      </div>
      <div className="space-y-2 rounded-lg border border-border p-2">
        {[[JONAS.name], [JONAS.name, MAYA.name], [JONAS.name, MAYA.name, AYLIN.name]].map((names) => (
          <ActivityTypingIndicator key={names.length} names={names} />
        ))}
      </div>
    </div>
  );
}

function Attachments() {
  const statuses: ActivityAttachmentStatus[] = ['ready', 'loading', 'uploading', 'failed', 'unavailable'];
  return (
    <div className="max-w-xl space-y-4">
      <ActivityCommentAttachments>
        <ActivityCommentImage name="hero-crop.png" src={placeholderImage(192, 192, 'Hero', 200)} onOpen={() => undefined} />
        <ActivityCommentImage name="loading.png" status="loading" />
        <ActivityCommentImage name="gone.png" status="unavailable" />
      </ActivityCommentAttachments>
      <ActivityCommentAttachments>
        {statuses.map((status) => (
          <ActivityCommentFile
            key={status}
            name={`${status}-brief.pdf`}
            href={status === 'ready' ? '#' : undefined}
            status={status}
            description="128 KB"
          />
        ))}
      </ActivityCommentAttachments>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/activity',
  title: 'Activity',
  description:
    'The activity and comments timeline as composable parts: a timeline shell with filters and states, comment parts built on Message and Bubble, event rows and a composer with mentions. Data and labels come from the consumer.',
  covers: [
    'ActivityAvatar',
    'ActivityTimeline',
    'ActivityTimelineHeader',
    'ActivityTimelineTitle',
    'ActivityTimelineFilters',
    'ActivityTimelineBody',
    'ActivityTimelineList',
    'ActivityTimelineEmpty',
    'ActivityTimelineLoading',
    'ActivityTimelineError',
    'ActivityTimelineLinkMissing',
    'ActivityTimelineFooter',
    'ActivityTimelineEntry',
    'ActivityTimelineDay',
    'ActivityTimelineLoadMore',
    'ActivityEventRun',
    'ActivityComment',
    'ActivityCommentAvatar',
    'ActivityCommentContent',
    'ActivityCommentHeader',
    'ActivityCommentAuthor',
    'ActivityCommentTime',
    'ActivityCommentEdited',
    'ActivityCommentBody',
    'ActivityCommentReactions',
    'ActivityCommentActions',
    'ActivityCommentAction',
    'ActivityCommentStatus',
    'ActivityCommentCopyLink',
    'ActivityCommentThreadToggle',
    'ActivityCommentThread',
    'ActivityCommentThreadError',
    'ActivityCommentResolve',
    'ActivityCommentResolved',
    'ActivityCommentResolvedMark',
    'ActivityCommentAttachments',
    'ActivityCommentImage',
    'ActivityCommentFile',
    'ActivityCommentEditForm',
    'ActivityCommentOwnerActions',
    'ActivityEventItem',
    'ActivityComposer',
    'ActivityComposerReply',
    'ActivityComposerAvatar',
    'ActivityComposerField',
    'ActivityComposerToolbar',
    'ActivityComposerHint',
    'ActivityComposerAttach',
    'ActivityComposerAttachments',
    'ActivityComposerAttachment',
    'ActivityComposerSubmit',
    'ActivityPresence',
    'ActivityTypingIndicator',
    'ActivityLabelsProvider',
  ],
  stories: [
    {
      name: 'Sidebar thread',
      description:
        'A working thread, oldest first and opened at the latest entry: filter, comment (Enter sends), reply in a thread ("1 reply" opens it), resolve or reopen a thread (a resolved one folds to one line; a reply reopens it), react, and edit or delete your own comment. Days get a heading, three or more events in a row fold into one line, and "Load older" fetches earlier history. A sent comment shows Sending… until stored; one that mentions "fail" shows Couldn\'t send with Retry and Discard. Attach files with the paperclip, by dropping them on the composer or by pasting; a comment may be only files.',
      render: Sidebar,
    },
    {
      name: 'Inline thread',
      description: 'The same parts in the `inline` layout: newest first, the composer above the list and "Load older" at the bottom.',
      render: Inline,
    },
    {
      name: 'States',
      description:
        'Empty (follows the filter), loading, error with retry, a link to a comment the thread no longer has, and an open thread whose replies did not load.',
      render: States,
    },
    {
      name: 'Linked comment',
      description:
        'A comment opened from a link: `id` is the scroll target and `highlighted` marks it, fading when turned off. Copy link confirms for a moment and announces it.',
      render: LinkedComment,
    },
    {
      name: 'Event tones',
      description:
        'Events are quiet one-line notes on the rail. The tone sets the marker, `icon` swaps its symbol, and `from` / `to` show a field change.',
      render: EventTones,
    },
    {
      name: 'Labels from a provider',
      description: 'One `ActivityLabelsProvider` translates every part under it; nest another to override a few keys.',
      render: ProvidedLabels,
    },
    { name: 'Avatars', render: Avatars },
    {
      name: 'Composer states',
      description: 'Mentions, submitting, disabled, attachments waiting (preview, uploading, failed), and a narrow container.',
      render: ComposerStates,
    },
    {
      name: 'Attachments',
      description:
        'Attachments under a comment: image thumbnails (open in place or in a new tab) and file rows, in every link state — ready, loading, uploading, failed and unavailable.',
      render: Attachments,
    },
    {
      name: 'Presence and typing',
      description:
        'Others viewing as stacked avatars for the header ("+N" past `max`, one name for screen readers), and the typing line above the composer for one, two or more people. The sidebar thread shows both live.',
      render: PresenceAndTyping,
    },
  ],
});
