# Changelog

## 2.2.0

### Patch Changes

- Updated dependencies [f72d254]
  - @publikit/ui@2.2.0
  - @publikit/utils@2.2.0

## 2.1.0

### Patch Changes

- Updated dependencies [baa3c83]
  - @publikit/ui@2.1.0
  - @publikit/utils@2.1.0

## 2.0.0

### Patch Changes

- 680e107: Review the 2.x migration guide in `docs/migration.md` inside the installed package. The README lists exact install commands, peer versions and any required Tailwind imports.
- 5639269: Link each package to its source directory, README and shared issue tracker in Pirimera/publikit. Catalogs record the checkout commit.
- Updated dependencies [680e107, 5639269]
  - @publikit/ui@2.0.0
  - @publikit/utils@2.0.0

## 2.0 migration notes

These notes describe changes in the source tree before the first coordinated 2.x release. See the [migration guide](../../docs/migration.md) for upgrade steps.

### Fixed

- Keep expanded event groups open as earlier pages arrive. Group consecutive events in a single pass.
- Preserve supplementary letters and combining marks in avatar initials.
- Treat combining marks and supplementary Unicode letters as part of a word when detecting mentions.
- Announce unavailable images, handle blank attachment links and consume file drops while the composer is locked.
- Wrap touch actions in narrow threads and keep the field readable when only the send button is disabled.
- Reset clipboard feedback on link changes and restart its timeout after each successful copy.

### Changed

- **Composable parts.** The timeline, comment and composer are now parts you
  place yourself instead of slot props:
  - `ActivityTimeline` takes only `layout`; its header, filters, body, footer
    and states are `ActivityTimelineHeader`, `ActivityTimelineTitle`,
    `ActivityTimelineFilters`, `ActivityTimelineBody`, `ActivityTimelineList`,
    `ActivityTimelineFooter`, `ActivityTimelineEmpty`,
    `ActivityTimelineLoading` and `ActivityTimelineError`.
  - `ActivityCommentItem` is replaced by `ActivityComment` and its parts, built
    on `Message` / `Bubble` from `@publikit/ui`. The `replies` slot is now
    `ActivityCommentThread` (nested replies); quoting the answered comment is
    gone — a reply sits in its thread instead.
  - `ActivityComposer` holds the draft (`value` / `onValueChange`) and the send
    rule; `submitOnEnter` (default on, IME-safe) replaces each consumer's
    `onKeyDown`. Its parts are `ActivityComposerReply`,
    `ActivityComposerAvatar`, `ActivityComposerField`,
    `ActivityComposerToolbar`, `ActivityComposerHint` and
    `ActivityComposerSubmit`. The field grows with its text (`Textarea`
    `autoResize`, ghost variant) and never shows an OS scrollbar.
- **One labels model.** `ActivityLabels` covers every string, including the
  timeline, empty states and the delete confirmation;
  `ActivityTimelineLabels`, `ActivityCommentOwnerLabels` and the per-component
  `labels` props are gone. Providers nest and override key by key.
- Filters are a `ToggleGroup` (one always selected); owner actions use
  `Button` and a destructive `AlertDialogAction`; the edit form uses `Textarea`.
- `ActivityCommentEditForm` takes `onValueChange` instead of `onChange`.
- **Visual refresh.**
  - `ActivityEventTone` is now semantic: `create`, `change`, `status`,
    `publish`, `danger`, `neutral` (default) replace `save`, `update` and
    `default`. Markers use theme tokens instead of fixed blue/green/purple, and
    each tone has an icon; `icon` overrides it.
  - Events are one quiet line (action, actor, time) on a small marker; comments
    keep the visual weight.
  - The rail is continuous from entry to entry, and entries added after the
    first render fade in (off with reduced motion).
  - Type scale: comment text 14px, author 14px semibold, everything else 12px;
    the 8–11px sizes are gone (avatar initials, count badge). `ActivityAvatar`
    `sm` is 24px.
  - Filters are a joined segmented control; `counts` writes each filter's count
    into it. Title and filters share one row when there is room, and the title
    uses one icon in both layouts.
  - `ActivityCommentAction` takes `icon` and `label` instead of children: with
    a mouse the floating bar shows icons with tooltips so it no longer covers
    the author; on touch the labels show. A disabled action stays focusable
    (`aria-disabled`).
- `ActivityEventItem` takes `time` (any node, e.g. a `LiveTimestamp`) instead
  of the `timestampLabel` string.

### Added

- Presence and typing: `ActivityPresence` (stacked avatars of the others
  viewing, `max` with "+N") and `ActivityTypingIndicator` (a polite status
  line above the composer). Labels `viewing(names)` and `typing(names)`.
- Attachments: `ActivityComposer` `onFilesAdd` (drop with a drop target,
  paste, `ActivityComposerAttach`) and `hasAttachments` (send with no text);
  `ActivityComposerAttachments` / `ActivityComposerAttachment` (preview,
  progress, failed, remove); `ActivityCommentAttachments`,
  `ActivityCommentImage` and `ActivityCommentFile` with an
  `ActivityAttachmentStatus` (`ready`, `loading`, `uploading`, `failed`,
  `unavailable`). Labels `attach`, `attachments`, `removeAttachment`,
  `dropFiles`, `attachmentUploading`, `attachmentFailed`, `openAttachment`,
  `attachmentUnavailable`.
- Threads and resolve: `ActivityCommentThreadToggle` ("N replies" / "Hide
  replies"), `ActivityCommentThread` `id`, `ActivityCommentThreadError`,
  `ActivityCommentResolve` (Resolve / Reopen action), `ActivityCommentResolved`
  (a resolved thread folded to one line with Show / Reopen) and
  `ActivityCommentResolvedMark`. Labels `replies`, `hideReplies`,
  `repliesError`, `resolve`, `reopen`, `resolved`, `resolvedBy`,
  `showResolved`.
- Comment links: `ActivityComment` `id`, `ActivityCommentCopyLink` (copies
  `href`, confirms and announces "Link copied") and `ActivityTimelineLinkMissing`.
  Labels `copyLink`, `linkCopied`, `linkMissing`.
- Delivery state: `ActivityComment` `status` (`sent` default, `pending`,
  `failed`) and the `ActivityCommentStatus` part ("Sending…", or "Couldn't
  send" with Retry and Discard, in a status region). Labels `sending`,
  `failed`, `discard`; Retry reuses `retry`.
- `ActivityTimeline` `order` (`oldest-first` default, `newest-first`). In the
  `sidebar` layout an oldest-first body opens at the newest entry, follows new
  ones and shows a jump-to-latest button.
- `ActivityTimelineDay` and `formatActivityDay` for day headings (Today,
  Yesterday, weekday, then the date, localized through `Intl`).
- `ActivityEventRun` and `buildActivityTimelineRows`: three or more
  consecutive events of one day fold into one line until opened.
- `ActivityEventItem` `from` / `to` for field changes.
- `ActivityTimelineLoadMore` for older history.
- Labels `changedFrom`, `changedTo`, `hiddenEvents`, `showEvents`, `loadOlder`.

- First release: the activity components moved out of `@publikit/ui`.
- `ActivityAvatar`, `ActivityCommentAction`, `actorInitials`.
- `ActivityLabelsProvider`, `DEFAULT_ACTIVITY_LABELS`: the strings no longer come
  from `UiLabels.activity`.
- `splitMentions`: reads back the `@Name` mentions the composer inserts, including
  multi-word and non-ASCII names.

### Removed

- `ActivityActorHeader` (use `ActivityAvatar`), `emptyLabelForFilter`,
  `ActivityComposerReplyTarget`.
- `ActivityReactionChips` / `ActivityReactionPicker`: now `ReactionChips` /
  `ReactionPicker` in `@publikit/ui`, with their labels in `UiLabels.reactions`.

### Fixed

- `ActivityCommentEditForm` no longer saves or cancels on Enter / Escape while an
  input method is composing.
