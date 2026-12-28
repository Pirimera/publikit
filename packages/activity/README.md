# @publikit/activity

Presentational **activity + comments** parts: a timeline of comments and system events with a composer. Use it for a document history or a task discussion.

Domain data, permissions and persistence stay in the consumer. This package owns the parts and how they fit together. It is built on `@publikit/ui` (comments on `Message` / `Bubble`, filters on `ToggleGroup`, the field on `Textarea`) and the UI SDK `Timeline` and `TriggerMenu`.

Install `@publikit/activity` from npm. Pin all direct Publikit dependencies to the same version.
With `@publikit/cli` installed, run `publikit styles activity` to list the CSS imports.

## External packages

| Package | Installed by | License | Used for |
|---|---|---|---|
| `@ui-sdk/react` | This package | Apache-2.0 | `Timeline` and `TriggerMenu` behaviour |
| `@ui-sdk/core` | This package | Apache-2.0 | The one core copy `@ui-sdk/react` runs on; same pin as `@publikit/ui` |
| `lucide-react` | The app | ISC | Icons |
| `react` | The app | MIT | Runtime of the components |
| `react-dom` | The app | MIT | Peer of `@publikit/ui`, which this package draws with |

## Parts

Every piece is a part you place yourself, so a thread shows only what it uses and new needs come as new parts, not new props. Text parts default to a label and take `children` to override it.

| Group | Parts | Role |
|-------|-------|------|
| Timeline | `ActivityTimeline` (`layout`: `sidebar` / `inline`, `order`), `ActivityTimelineHeader`, `ActivityTimelineTitle` (`count`), `ActivityTimelineFilters` (`counts`), `ActivityTimelineBody`, `ActivityTimelineList`, `ActivityTimelineFooter` | Shell. `sidebar`: header, scrolling body, pinned footer. `inline`: a stack; place the composer where you want it. Title and the segmented filters share a row when there is room |
| States | `ActivityTimelineEmpty` (`filter`), `ActivityTimelineLoading`, `ActivityTimelineError` (`onRetry`), `ActivityTimelineLoadMore` (`onLoad`, `loading`), `ActivityTimelineLinkMissing` | Inside the body instead of, or above, the list. Load more sits at the oldest end of the list |
| Entry | `ActivityTimelineEntry`, `ActivityTimelineDay` | One event (UI SDK `TimelineItem`). Its rail runs from under the avatar or marker to the next entry; entries added after the first render fade in (not with reduced motion). A day heading goes first inside the entry that starts the day, and the rail starts below it |
| Comment | `ActivityComment` (`id`, `highlighted`, `status`), `ActivityCommentAvatar`, `ActivityCommentContent`, `ActivityCommentHeader`, `ActivityCommentAuthor`, `ActivityCommentTime`, `ActivityCommentEdited`, `ActivityCommentBody`, `ActivityCommentReactions`, `ActivityCommentActions`, `ActivityCommentAction` (`icon`, `label`), `ActivityCommentStatus` (`status`, `onRetry`, `onDiscard`), `ActivityCommentCopyLink` (`href`, `onCopyError`) | A comment on `Message` / `Bubble`. With a mouse the actions float over the top end corner on hover/focus as icons with tooltips; on touch they sit in a row under it with their labels |
| Thread | `ActivityCommentThreadToggle` (`count`, `expanded`, `onToggle`, `controls`, `loading`), `ActivityCommentThread` (`id`), `ActivityCommentThreadError` (`onRetry`), `ActivityCommentResolve` (`resolved`, `onToggle`), `ActivityCommentResolved` (`resolvedBy`, `onShow`, `onReopen`), `ActivityCommentResolvedMark` | Replies under a top-level comment and the resolve state of that thread |
| Comment helpers | `ActivityCommentEditForm`, `ActivityCommentOwnerActions` | Inline edit (Enter saves, Escape cancels); the author's edit + delete with a confirmation |
| Event | `ActivityEventItem` (`time`, `tone`, `icon`, `from`, `to`), `ActivityEventRun` (`count`, `actors`, `onExpand`) | A system event as one quiet line on the rail. Tones: `create`, `change`, `status`, `publish` (milestone), `danger`, `neutral`; each has a theme colour and an icon, and `icon` swaps the symbol. `from` / `to` add a second line with the old value struck through. A run folds consecutive events into one line with a Show button |
| Composer | `ActivityComposer` (`hasAttachments`, `onFilesAdd`), `ActivityComposerReply`, `ActivityComposerAvatar`, `ActivityComposerField`, `ActivityComposerToolbar`, `ActivityComposerHint`, `ActivityComposerAttach` (`accept`), `ActivityComposerAttachments`, `ActivityComposerAttachment` (`previewUrl`, `progress`, `failed`, `onRemove`), `ActivityComposerSubmit` | The root holds the draft and the send rule (`submitOnEnter`, IME-safe); the field grows with its text up to a maximum and lists `@` mentions |
| Attachments | `ActivityCommentAttachments`, `ActivityCommentImage` (`src`, `status`, `onOpen`), `ActivityCommentFile` (`href`, `status`, `description`, extra actions as children) | Files under a comment: image thumbnails and file rows that wrap together |
| Presence | `ActivityPresence` (`actors`, `max`), `ActivityTypingIndicator` (`names`) | Others viewing as stacked avatars with "+N" (one image named "Ada and Bo are viewing"), for the header; the typing line above the composer |
| Rows | `buildActivityTimelineRows`, `formatActivityDay` | Turns ordered items into rows: marks where each day starts and folds three or more consecutive events of one day into a run (`expanded` opens a run by its key). `formatActivityDay` names the day: Today / Yesterday, the weekday within a week, then the date, all through `Intl` |
| Other | `ActivityAvatar`, `ActivityLabelsProvider`, `actorInitials`, `splitMentions` | Avatar with initials; strings; mention parsing (`@` + a candidate's exact name, longest first, Unicode-aware word edges) |

## Order and time

Pass the entries in the order you set with `order`. `oldest-first` (default) reads like a conversation: in the `sidebar` layout the body opens at the newest entry next to the composer, follows new ones and offers a jump-to-latest button. `newest-first` suits an inline pane with the composer on top. Either way, put `ActivityTimelineLoadMore` at the oldest end.

`time` on events and the children of `ActivityCommentTime` take any node; a `LiveTimestamp` from `@publikit/ui` keeps relative times current and shows the full date in a tooltip.

Use stable IDs for events and comments. Keep the first event ID of an opened run in `expanded`. The group stays open when an earlier page adds events to that day or the display order changes.

## Sending

Show a comment the moment it is sent, before the server has it. `ActivityComment` `status="pending"` dims the body and marks the row busy; put `ActivityCommentStatus` in its content for the delivery line: "Sending…", then "Couldn't send" with Retry and Discard on `failed`. Keep the row under the same key from send to stored (e.g. key it by a client-generated id the server echoes back) so the line's status region announces each change; on `sent` the line takes no space. Leave reactions, replies and edits off until the comment is stored. Resending must not post twice: retry with the same client id and let the server return the comment it already stored.

## Links to a comment

Give each stored comment an `id` so a link can scroll to it, and `ActivityCommentCopyLink` in its actions: it copies `href`, shows "Link copied" for a moment and announces it (`onCopyError` when the clipboard refuses). When a page opens from such a link, load until the comment is in the list, scroll it into view and set `highlighted` for a few seconds — the highlight fades when it turns off. If the thread does not have it, show `ActivityTimelineLinkMissing` in the body.

## Threads and resolve

Replies hang under a top-level comment; there is no reply to a reply. Put `ActivityCommentThreadToggle` in the comment's content after the actions ("3 replies", or "Hide replies" once open, `aria-expanded` and `aria-controls` the thread) and, while open, `ActivityCommentThread` with the replies as `ActivityComment`s; load the replies when it opens and show `ActivityCommentThreadError` inside it if they fail. Open the thread when the viewer replies, so the new reply is in view.

`ActivityCommentResolve` in a top-level comment's actions resolves the thread or reopens it. Draw a resolved thread as `ActivityCommentResolved` in place of the comment — one line, "Resolved by Ada · <excerpt>", with Show and Reopen (omit `onReopen` for readers) — and once shown, put `ActivityCommentResolvedMark` in its header. A new reply should reopen the thread.

## Attachments

Pass `onFilesAdd` to `ActivityComposer` and it takes files dropped on it (with a "Drop files to attach" target while they are dragged over), pasted into the field, or chosen with `ActivityComposerAttach` in the toolbar. The parts only hand over `File`s — checking types, uploading and keeping the list are the host's. Show the waiting files as `ActivityComposerAttachment`s in `ActivityComposerAttachments` inside the field, above the toolbar; the row wraps instead of scrolling. Set `hasAttachments` while any are waiting, so a comment may be sent with no text.

Under a sent comment, `ActivityCommentAttachments` holds `ActivityCommentImage` thumbnails and `ActivityCommentFile` rows. Both take a `status`: `ready` (linked to `src` / `href`; an image with `onOpen` opens in place instead), `loading` while the link is fetched, `uploading` while the comment is on its way, `failed` when it was not sent, and `unavailable` when no link could be made.

A ready attachment with a missing or blank URL is unavailable. Hosts own object URLs for local previews. Revoke them when removed or unmounted and keep them alive while a submitted comment still uses them. Clear pending files when changing records or viewers.

## Presence and typing

`ActivityPresence` takes the others looking at the thread (never the viewer) and renders nothing while there are none; put it in `ActivityTimelineHeader`. `ActivityTypingIndicator` takes the names of the others typing and says "Ada is typing…", "Ada and Bo are typing…" or "Several people are typing…" (labels `viewing` and `typing`, both functions of the names). Keep it rendered when nobody types — it is a `role="status"` region and stays empty, so screen readers announce the line when it appears. The dots stop with reduced motion. Who is present, and when typing starts and stops, is the host's (e.g. Realtime presence).

## Type and colour

Comment text is 14px, author names 14px semibold, and every other line (times, events, filters, hints) 12px; nothing is smaller. Colours come only from theme tokens (`primary`, `success`, `destructive`, `muted`), so palettes and dark mode carry over.

## Labels

All strings come from one `ActivityLabels` object with English defaults (`DEFAULT_ACTIVITY_LABELS`). Translate them once with `ActivityLabelsProvider` around the thread; nest another provider to change a few keys for a subtree (e.g. entity-specific empty states). Text parts also take `children`, and `ActivityComposerField` / `ActivityComposerSubmit` take `placeholder` / `label`.

## Usage sketch

```tsx
<ActivityLabelsProvider labels={translatedLabels}>
  <ActivityTimeline layout="sidebar">
    <ActivityTimelineHeader>
      <ActivityTimelineTitle count={items.length} />
      <ActivityTimelineFilters value={filter} onValueChange={setFilter} />
    </ActivityTimelineHeader>
    <ActivityTimelineBody>
      {items.length === 0 ? (
        <ActivityTimelineEmpty filter={filter} />
      ) : (
        <>
          {hasOlder ? <ActivityTimelineLoadMore onLoad={loadOlder} loading={loadingOlder} /> : null}
          <ActivityTimelineList>
            {buildActivityTimelineRows(items, {
              getId: (item) => item.id,
              getDate: (item) => item.createdAt,
              isEvent: (item) => item.kind === 'event',
              expanded,
            }).map((row) => (
              <ActivityTimelineEntry key={row.key}>
                {row.dayStart ? <ActivityTimelineDay>{formatActivityDay(row.date, locale)}</ActivityTimelineDay> : null}
                {row.kind === 'run' ? (
                  <ActivityEventRun count={row.items.length} onExpand={() => expand(row.key)} />
                ) : row.item.kind === 'comment' ? (
                  <ActivityComment>
                    <ActivityCommentAvatar actor={row.item.actor} />
                    <ActivityCommentContent>
                      <ActivityCommentHeader>
                        <ActivityCommentAuthor>{row.item.actor.name}</ActivityCommentAuthor>
                        <ActivityCommentTime dateTime={row.item.createdAt}>
                          <LiveTimestamp date={row.item.createdAt} />
                        </ActivityCommentTime>
                      </ActivityCommentHeader>
                      <ActivityCommentBody>{row.item.body}</ActivityCommentBody>
                    </ActivityCommentContent>
                  </ActivityComment>
                ) : (
                  <ActivityEventItem
                    action={row.item.action}
                    actorName={row.item.actorName}
                    time={<LiveTimestamp date={row.item.createdAt} />}
                    dateTime={row.item.createdAt}
                    from={row.item.from}
                    to={row.item.to}
                  />
                )}
              </ActivityTimelineEntry>
            ))}
          </ActivityTimelineList>
        </>
      )}
    </ActivityTimelineBody>
    <ActivityTimelineFooter>
      <ActivityComposer value={draft} onValueChange={setDraft} onSubmit={send}>
        <ActivityComposerAvatar actor={me} />
        <ActivityComposerField mentionCandidates={people}>
          <ActivityComposerToolbar>
            <ActivityComposerHint>@ to mention · Enter to send</ActivityComposerHint>
            <ActivityComposerSubmit />
          </ActivityComposerToolbar>
        </ActivityComposerField>
      </ActivityComposer>
    </ActivityTimelineFooter>
  </ActivityTimeline>
</ActivityLabelsProvider>
```

## Keyboard and screen readers

The list is a UI SDK Timeline: one tab stop, ArrowUp / ArrowDown / Home / End between events, Tab into the buttons inside an event. Each event is named by its row's title (`ActivityCommentAuthor`, or the event phrase) and described by its time, so direct children of `ActivityTimelineList` must be `ActivityTimelineEntry`. Replies inside `ActivityCommentThread` do not rename the entry. Filters are a single-choice toggle group (`aria-pressed`); loading is a `status`, a load error an `alert`, and a comment's delivery line a `status` (a pending row is `aria-busy`). A field change reads as "from Low to High" (the from / to words are visually hidden), and Load more stays focusable and reports `aria-busy` while it loads.

## Boundaries

- The host supplies records, permissions and persistence through props.
- Labels are passed in or provided (i18n lives with the consumer)
- Mentions, watchers, and RPC calls stay in the consumer
