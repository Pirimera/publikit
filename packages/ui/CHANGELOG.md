# Changelog

All notable changes to `@publikit/ui` will be documented in this file.

## 2.2.0

### Minor Changes

- f72d254: Jump straight to a month and a year: `showMonthYearSelect` on `Calendar`, `CalendarMonths` and `DatePicker` puts two selects above the days. The years run from `min` to `max`, which suits birthdays. The month and year range pickers use the same `Select` in place of the browser's.
  
  `DatePicker` also takes `name` (with `startName` and `endName` for a range), `form`, `required`, `readOnly`, `clearable` and `unavailable`. It submits ISO dates, and an empty `required` picker shows the `FieldError` of its `Field`. Previous and Next skip unavailable days. Each prop is off by default. Translate the clear button with `UiLabels.datePicker.clear`.
  
  Five more props do more with the day calendar:
  
  - `showWeekNumbers`, also on `Calendar` and `CalendarMonths`, numbers the weeks.
  - `presets` lists ready-made dates or ranges beside the calendar.
  - `allowInput` lets people type the date, or both ends of a range.
  - `showTime` adds a time, and submits `2026-10-27T14:30`.
  - `mode="multiple"` picks any number of days. Its `value` is a `Date[]`.
  
  An empty `FieldError` now words the problems of a typed date or time from `UiLabels.fieldError`, which `DateInput` and `TimeInput` showed in English only.
  
  The new texts are `UiLabels.weekNumber`, `UiLabels.fieldError` and `start`, `end`, `time`, `presets` and `selectedCount` of `UiLabels.datePicker`.
  
  ```tsx
  <DatePicker value={birthday} onChange={setBirthday} showMonthYearSelect min={new Date(1920, 0, 1)} max={new Date()} />
  ```

### Patch Changes

- Updated dependencies
  - @publikit/hooks@2.2.0
  - @publikit/utils@2.2.0

## 2.1.0

### Patch Changes

- baa3c83: Fix blank rows and keyboard scrolling in DataTable as the viewport, row density or group layout changes. Keep focus on the same record and column after sorting or reordering. Align column widths and order across TableView groups.
  
  Check that a table lower on the page fills its viewport and that the last row stays reachable after collapsing a group. Tab into the grid, sort a header with Enter, and move between pinned columns with the arrow keys.
- Updated dependencies
  - @publikit/hooks@2.1.0
  - @publikit/utils@2.1.0

## 2.0.0

### Patch Changes

- 680e107: Review the 2.x migration guide in `docs/migration.md` inside the installed package. The README lists exact install commands, peer versions and any required Tailwind imports.
- 5639269: Link each package to its source directory, README and shared issue tracker in Pirimera/publikit. Catalogs record the checkout commit.
- Updated dependencies [680e107, 5639269]
  - @publikit/hooks@2.0.0
  - @publikit/utils@2.0.0

## 2.0 migration notes

These notes describe changes in the source tree before the first coordinated 2.x release. See the [migration guide](../../docs/migration.md) for upgrade steps.

- Add `constrainContent` to `AnimatedWidth` for controls that shrink with their flex parent and expand when their label changes.

### Changed

- `ItemControlProps` replaces `WorkItemCardControlProps` and is shared by record cards, including `MediaCard`. Spread it on the primary button.

- `VirtualList` measures variable-height rows, keeps focus while scrolling and supports a shared viewport. `useGridColumnCount` follows the same breakpoints as the card skeleton.

- `ExpandableDrawer` forwards `onOpenChangeComplete`. Register shortcuts scoped to a drawer with `useDrawerShortcut` and its content ref.
- Opening a data table row preserves the bulk selection. Selection-only tables toggle membership on a plain press.

- Labels: new `UiLabels.dataTable` (`table`, `selectAll`, `selectRow`) and `UiLabels.datePicker.month` /
  `year`. A nested `UiLabelsProvider` keeps the labels it does not name from the provider around it.
- `DataTable`: `DEFAULT_DATA_TABLE_LABELS` and the unused `density*` labels are gone; defaults come from
  `UiLabels.dataTable`. On its own it scrolls both ways. Shift + arrows resize the focused column.
- `ToggleGroup` with several values needs `type="multiple"` or `multiple`, so the value type is known.
- `LoadingState` announces its label as text and no longer sets `aria-busy`.
- `ReactionChips` renders its `trailing` control without reactions, shows names in a tooltip instead of
  `title`, and a chip that cannot be toggled is a button that shows those names.
- `TrayBar` buttons are named with the item: “Open: Report”, “Remove from tray: Report”.
- `CatalogCard` with `dimmed` fades the logo only, so its text keeps its contrast.

### Fixed

- A `DataTable` cell leaves presses and keys inside lists and menus to the popup.
- `TagInput`, `TreeSelect`, `Cascader` and `LanguageSelector` submit committed values
  under their field name. Locking a field closes its picker and disables tag removal.
- `DatePicker` keeps the requested day when moving from a leap February, respects
  bounds for custom Today values, and avoids expanding ranges when the navigation
  unit differs from the selection unit. Week labels hydrate across locales.
- `Bubble` follows the nearest palette, including dark themes set below the document root.
- Pickers and fields inside a `Field` take its label, its disabled state and its error: `DatePicker`,
  `TreeSelect`, `Cascader`, `LanguageSelector`, `MultiSelect`, `TagInput`, `SearchInput`, `OTPInput`.
- `DatePicker`: Previous, Next, Today and the month and year lists stop at `min` and `max`; a whole month
  stays whole when it moves; the year list turns the page without choosing.
- `DataTable`: buttons in cells keep their clicks and keys; sorting works with Enter and Space; the tab
  stop survives removed rows; the page scrolls only for a row that is out of view.
- `Chart`: colours with an alpha work, any `id` binds, numeric axis values head the tooltip, numbers follow
  the page's language, and the focused chart shows an outline.
- `Carousel`: slides keep their state when one is removed; step buttons accept other icons and keep the
  focus on the last page.
- `ExpandableDrawer`: what is typed in the body stays when the drawer expands.
- `FloatingToolbar`, `InfoTooltip`, `LiveTimestamp`: no hydration mismatch in server-rendered pages.
- `BlurImage` starts over with each `src`, and shows an image that loaded before hydration.
- `TagInput`, `TrayBar`: removing an item keeps the focus nearby. `TagInput` leaves the Enter that ends a
  Japanese or Chinese composition alone in Safari.
- `SearchInput`: a debounced field follows a value the parent sets.
- `QuickActionsBar`: a disabled action is not followed from the keyboard.
- `Rating` fills a star by its share. `Badge` renders nothing for `false`, `''` and `NaN`. `ProgressRing`
  draws an empty ring for `NaN`.
- Touch: `InfoTooltip` opens on a tap; hover-only actions of `ItemActions`, `TrayBar` and `WorkItemCard` show.
- Focus is visible on controls that are invalid or selected. Image cropper handles have a 24px target.
- `TrayBar` stays inside a narrow screen; its items scroll.
- Text on the `destructive` `Bubble`, on a failed `Attachment` and in the `MultiToggle` count is easier to read.
- Spinners and skeletons follow reduced motion.
- `ScrollArea` clips the axis it does not scroll. UI SDK writes `overflow: auto`
  inline, so the earlier style had no effect in browsers and a vertical pane
  could pan sideways.
- `DatePicker`'s trigger name always holds its visible text, and a custom trigger
  is named by its own content. Give an icon-only trigger an `aria-label`.
- `ExpandableDrawer` stays on its edge while it expands (UI SDK beta.26).
- The bar chart cursor has no outline with Recharts 3.11.

- `ExpandableDrawer` still names the dialog from `title` when `showHeader` is false.
- `LiveTimestamp` renders a `<time datetime>` named by its relative text, so
  its tooltip trigger has an accessible name and screen readers hear the full
  date as its description.

### Added

- Type `DateLocale`: the `locale` of `DatePicker`.
- `WorkItemCard` / `WorkItemCardStat` (moved from `@publikit/views`, where they were
  `KanbanCard` / `KanbanCardStat`; `data-slot` values are now `work-item-card*`).
- `StatCard` with `tone`, `trend`, `info` and `size`; it replaces the local stat
  cards in apps. Labels: `UiLabels.statTrendUp` / `statTrendDown`.
- Navigation list rules shared by the rail and the bottom bar:
  `deriveNavLists` (displayed / overflow split with pinned items;
  `{ capPinned }` caps pinned items too), `isNavItemVisible`,
  `resolveNavItemBadge` and the `NavListItem` / `NavBadge` types. They were
  `@publikit/navigationrail`'s `deriveRailLists` / `isItemVisible` /
  `resolveItemBadge`.
- `NavItem` wraps the icon + badge in an inner `relative` (`data-slot="item-icon"`)
  so count badges sit on the icon when `itemIconWrapper` has padding.
- `NavItem` badge `'dot'` (class `itemBadgeDot`), read after the name as
  `UiLabels.navBadgeDot` (default "New activity").
- `NavItemData.activeIcon`: shown instead of `icon` while the item is active.
- `TrayBar` clears the bottom bar with `--bottom-navigation-inset` (from
  `@publikit/bottomnavigation/styles.css`, safe area included) instead of a
  fixed `bottom-20`.
- `Textarea`: `variant="ghost"` for a field inside a shell that draws the border
  (a composer box). It hides the scrollbar and fades the scrolled edges, so with
  `autoResize` and a `max-h-*` it never shows an OS scrollbar.
- `AlertDialogAction`: `variant` (`default` / `destructive`).
- (Consumers) `@publikit/imagepicker` rebuilds on `FilePicker` + `Listbox` + `ImageCropper` as composite parts.
- `Listbox` parts over UI SDK Listbox: `Listbox`, `ListboxItem`,
  `ListboxItemIndicator`, `ListboxItemIcon`, `ListboxGroup`,
  `ListboxGroupLabel` and `ListboxSeparator`, plus `createListboxController`
  and the value / change types. Selection (`data-selected`) and keyboard focus
  are drawn apart, for `activation="manual"` lists.
- `ColorPicker` parts over UI SDK Color Picker: `ColorPicker`,
  `ColorPickerArea`, `ColorPickerAreaCanvas`, `ColorPickerAreaThumb`,
  `ColorPickerSlider`, `ColorPickerSliderThumb`, `ColorPickerInput`,
  `ColorPickerChannelInput`, `ColorPickerSwatch`, `ColorPickerEyeDropper`,
  `ColorPickerSwatches` and `ColorPickerSwatchItem`, plus the SDK's color
  picker types. The eyedropper takes its name from the new `eyeDropper` UI
  label and hides where the browser has no EyeDropper API.
- `SelectTrigger`: `variant="pill"` (rounded, always 32px tall, primary border
  on focus), matching the other pill controls.
- `MultiSelect`: `icon` (a decorative icon before the selection, class key
  `triggerIcon`) and `renderOption` (custom row content after the checkbox;
  the row is still named by the label).

- `--tertiary` / `--tertiary-foreground` on the brand palette (light + dark) and
  `--color-tertiary*` in `theme.css` for multi-stop gradients (e.g. Dynamic Bar).

- `DatePicker`: `showToday` / `labels.today` / `getTodayValue`, and
  `navigationUnit` so previous/next can step by a period other than
  `granularity` (free range pick with week navigation).
- `SortableLists` with `SortableListsGroup`, `SortableListsItem`,
  `SortableListsHandle` and `SortableListsTarget`: several lists reordered and
  moved between by dragging a handle or with the keyboard (Up and Down move,
  Left and Right change the list), on UI SDK `createTransfer`. A list can sit
  inside another's item, `accepts` says which lists take an item, and a target
  takes a drop for a list that is not on screen (`onTargetDrop`).
  `isListFixed` makes a list a pool that keeps its order. Steps are announced
  from `UiLabels.sortableLists*`.
- `DragDrop` with `DragDropItem` and `DragDropTarget`: items dragged onto
  targets with a pointer, like files onto a folder, on UI SDK `bindDrag`,
  `bindDragPreview` and `createAutoScroll`. `onDrop` gets the item and the
  target, `canDrop` says which targets take an item, and `itemCount` marks the
  dragged copy with `data-drag-count` when it stands for a selection. It has no
  keyboard path.
- `SortableTree` with `SortableTreeRow` and `SortableTreeHandle`: a tree
  reordered and nested by dragging a handle or with the keyboard (Up and Down
  move, Left and Right change the level), on UI SDK `createTreeReorder`. It
  takes the rows on screen flat with their depth, moves an item with everything
  under it, reports the item's new parent and place, and sets no role, so
  `render` can make its rows a table's. Steps are announced from
  `UiLabels.sortableTree*`.
- `SortableList` with `SortableListItem` and `SortableListHandle`: a list
  reordered by dragging a handle or with the keyboard (Space or Enter picks up,
  arrows move, Escape puts back), on UI SDK `createReorder`. It is the first
  primitive this package defines itself (`definePrimitive`) instead of
  wrapping. Steps are announced from `UiLabels.sortable*`.
- `DateInput` and `TimeInput`: a date or time typed a part at a time, on UI SDK
  `date-input` / `time-input`. Values are the strings native inputs give
  (`2026-11-02`, `2026-11-02T14:30`, `14:30`), in the order and clock of the
  page language.
- `FileInput` with `FileInputTrigger`, `FileInputDropzone`, `FileInputList`,
  `FileInputItem` and `FileInputItemRemove`, on UI SDK `file-input`: choose,
  drop or paste files, with `accept` / `maxSize` / `maxFiles` checks. Its
  announcements and remove buttons are named from `UiLabels.fileInput`.
- `FilePicker`: the picker with no button of its own. A controller
  (`createFileInputController()`) opens it from a menu item or any handler, and
  `onSelect` takes the accepted files. `FileTrigger` is built on it.
- `FileTrigger`: a button that opens the picker and hands the accepted files
  to `onSelect`, for hosts that upload at once.
- `Input` `variant="ghost"`: no box, padding or focus ring, for a value edited in
  place (a title in a card header). It takes the size and font around it.
- `Slider` `thumbLabel`: the accessible name of the thumbs (a string, or a
  function of the thumb index for a range). `aria-label` on the slider names the
  group only, so a slider outside a `Field` had unnamed thumbs.
- `MessageScroller` / `MessageScrollerButton`: the scrolling body of a chat, on
  UI SDK `ScrollArea` `stickToEnd`. It opens at the newest message, follows the
  end while content grows and shows a "jump to latest" button when the reader is
  away from it (`UiLabels.scrollToLatest`).
- `createScrollAreaController` / `ScrollAreaController`: drive a `ScrollArea` or
  `MessageScroller` from outside (`controller` prop).
- `ScrollArea` `overlay`: content over the viewport, outside the scroller.
- `Bubble` `tail`, and the parts `BubbleMeta` (forwarded / pinned / edited
  line), `BubbleQuote` (the message being answered) and `BubbleActions` (shown
  on hover, on focus and while one of them has a popup open).
- `Message` `highlighted`, and `render` to change its element.

### Changed

- UI SDK `0.1.0-beta.26`. A sortable list keeps the dropped order for up to a
  second while the owner returns the new value, instead of jumping back.
- Peers: `lucide-react` 1 and `recharts` 3. Node 24 or newer for tools.

- `TagInput` leaves Enter to an input method that is composing, splits pasted
  text on line breaks as well as the separator, commits what is typed when the
  field is left, takes a `removeIcon` and `classNames.removeIcon`, and marks
  its root `data-disabled`. `@publikit/rulebuilder`'s tag editor is now built
  on it.
- `SortableList`, `SortableLists` and `SortableTree` scroll the handle into
  view after each keyboard step, so an item moved in a list that scrolls stays
  in sight. UI SDK's reorder behaviors leave that to the component.
- **Breaking:** `ExpandableDrawer` takes `contentRef` (the drawer's panel,
  e.g. a shortcut's `layer`) in place of `onKeyDown`.
- `InputOTP*` is now `OTPInput`, `OTPInputGroup`, `OTPInputSlot` and
  `OTPInputSeparator`, on UI SDK `otp-input`; the `input-otp` dependency is
  gone. `onChange` is `onValueChange`, `onValueCommit` reports a full code and
  `pattern` takes `"digits"` or a per-character regular expression.
  `containerClassName` and `pushPasswordManagerStrategy` are removed.
  `passwordManagerPolicy="block"` turns autofill off but can no longer set the
  password manager ignore attributes until vercel-labs/ui#1777 ships.
- `Bubble` takes its side from the `Message` around it; `align` on the bubble
  still wins. Each variant sets `--bubble-muted`, `--bubble-border`,
  `--bubble-inset` and `--bubble-link`, so content styles itself from the bubble
  it is in and needs no "own message" flag.
- `BubbleContent` is `rounded-2xl`; `MessageAvatar` keeps its width when empty
  and no longer draws a background; `MessageContent` has a `gap-1` rhythm and
  header / footer indent by `px-1`.

- `ItemActions` and the desktop `QuickActionsBar` are UI SDK toolbars: one tab
  stop, arrow keys between their items, and an accessible name
  (`UiLabels.itemActions.toolbar`, `UiLabels.quickActionsBar.label`).
- **Breaking:** `ItemActions` takes `displayMode`, `maxInlineActions`,
  `showOnHover` and `size` as props; `config` and `ItemActionsConfig` are gone
  (`ItemActionsOptions` types the set for hosts that pass them through).
- **Breaking:** `MultiToggle` and `MultiSelect` take their options as props too
  (`selectionMode`, `allowDeselect`, `emptyValue`; `maxVisibleValues`,
  `displayMode`, `clearable`, `showCheckboxes`, `closeOnSelect`, `badgeTone`);
  `config`, `MultiToggleConfig` and `MultiSelectConfig` are gone.
- **Breaking:** `Pagination` is the UI SDK pagination: give it `pageCount` (or
  `total` + `pageSize`) and `page` / `onPageChange` or `getHref`, and
  `PaginationList` hands its children the pages to show. `PaginationContent`
  → `PaginationList`, `PaginationLink` takes `page` (was `isActive` + `href`),
  and `PaginationFirst` / `PaginationLast` are new
  (`UiLabels.pagination.goToFirst` / `goToLast`).
- `ProgressRing` sits on the UI SDK `Progress` primitive, and `value={null}` is
  indeterminate.
- `TrayBar` builds its items from `Button`s; the remove button also shows while
  the item holds focus.
- **Breaking renames:** `MorphWidth` → `AnimatedWidth`; `Toolbar` and its `Toolbar*` types → `FloatingToolbar*`
  (`UiLabels.toolbar` → `UiLabels.floatingToolbar`), so the name no longer
  collides with the UI SDK `Toolbar` primitive; `NavItemButton*` → `NavItem*`; `TrayItem` /
  `TrayPosition` / `TrayLabels` → `TrayBarItem` / `TrayBarPosition` /
  `TrayBarLabels`; `QuickActionItem` / `QuickActionLinkRenderer` /
  `QuickActionRenderLinkArgs` / `QuickActionsLabels` → `QuickActionsBarItem` /
  `QuickActionsBarLinkRenderer` / `QuickActionsBarLinkArgs` /
  `QuickActionsBarLabels` (`mobileTrigger` → `label`); `LoadingVariant` →
  `LoadingStateVariant`; `LanguageOption` → `LanguageSelectorOption`;
  `ActivityReactionChips` / `ActivityReactionPicker` / `ActivityReaction` →
  `ReactionChips` / `ReactionPicker` / `Reaction`.
- `UiLabels`: `activity` → `reactions` (`add`, `names`); `quickActions` →
  `quickActionsBar`; `moreActions` → `itemActions.more`; `bottomNavigation` is
  gone.

### Removed

- **Moved:** the activity components to `@publikit/activity` and
  `BottomNavigation` to `@publikit/bottomnavigation`.
- `Sidebar*` and `useSidebar` (no consumer), with `UiLabels.toggleSidebar`;
  the `--sidebar-*` theme tokens stay.
- `Menubar` and `AspectRatio` (no consumer; Tailwind `aspect-*` covers the
  latter).
- `ViewScrollArea` (use `ScrollArea` with `className="h-full min-h-0"`),
  `LocationDisplay` (use `Marker` + `MarkerIcon` + `MarkerContent`) and
  `ActionChip` with its variants (one consumer, `TrayBar`, which now composes
  `Button`s).
- `BubbleReactions` (no consumer; reactions sit under the bubble as
  `ReactionChips`).

- The old `NavItem` and its variants (no consumer; the navigation item, then
  `NavItemButton`, now carries the name, and its label has `dir="auto"`).
- `ScrollButton`, `FloatingActionButton`, `QuickActionsWidget` and
  `FederatedBadge` (no consumer), with their `UiLabels` entries
  (`scrollButton`, `floatingActionButton`, `federatedBadge`,
  `quickActions.widgetLabel`).
- **Breaking:** `asChild` on every part. Pass the child element through `render`
  instead (`<DialogTrigger render={<Button />} />`); props, refs, classes and
  handlers merge onto it. Props that forward a trigger to `render` are typed
  `ReactElement`.
- **Breaking:** `Sheet*`. Use `Drawer` (`modal` for a blocking side panel).
- **Breaking:** `ItemActions` no longer stops click propagation. Do not render it
  inside a clickable element; activate the host through a stretched title button.
- `@shadcn/react` and the `MessageScroller` built on it (rebuilt on UI SDK, see
  Added).
- `@base-ui/react`, `shadcn` and `.base-ui-disable-scrollbar` CSS; the shadcn
  `data-open` / `data-checked` / orientation custom variants are gone — use
  bracket variants (`data-[open]:`).

### Changed

- `FloatingToolbar` (movable): only the position the user chose is stored. A toolbar
  pushed in by a smaller parent returns to that position when the parent grows
  again, and one the user never moved follows its default position. Before,
  the default and the pushed-in position were stored as if chosen.
- `Toolbar` drag handle: a press that does not move is a click and starts no
  drag; Escape puts the toolbar back; Alt with an arrow key moves it (Shift for
  a larger step); the handle no longer scrolls the page on touch.
- `DraggableInsetsInput` and `DraggableObstacle` (the types of `dragInsets` and
  `dragObstacles`) are exported from `@publikit/ui`; the drag behaviour moved
  here from `@publikit/hooks` and runs on UI SDK `bindDrag`.
- **Breaking:** `ShadcnBadge` / `shadcnBadgeVariants` are renamed `Pill` /
  `pillVariants` (`components/ui/pill.tsx`); `Badge` is unchanged.
- **Breaking:** `ActivityComposer` mentions run on UI SDK Trigger Menu:
  `onChange` receives the string value, `mentionOpen` / `mentionIndex` are gone,
  `mentionCandidates` is the full list (the composer filters and inserts), and
  `mentionResultsLabel` names the result count.
- `toast` is typed by Publikit-owned `ToastApi` / `ToastOptions`; UI SDK types no
  longer leak through `@publikit/ui/toast`.
- `ActivityTimeline` body is a UI SDK Timeline (one tab stop, arrow keys between
  events); children must be `ActivityTimelineEntry`. `showConnector` is removed —
  the connector hides after the last event. `ActivityCommentItem` /
  `ActivityEventItem` take an optional `dateTime`; filter pills set `aria-pressed`.

### Added

- `StretchedButton`: the title button that activates a whole card or row
  (stretched link); other controls stay siblings with `relative z-10`.
- `SelectClear`: clear button beside a `SelectTrigger` for optional selects.
- `DialogContent` `showOverlay` (default `true`).
- `@publikit/ui/utilities.css`: `no-scrollbar`, `scroll-fade` and `shimmer`
  utilities (vendored from shadcn/ui, MIT). Import it after `tailwindcss` in
  the host stylesheet.
- `ImageCropper` parts and `cropImage` (UI SDK Image Cropper); `Tree` parts with
  announcements from `UiLabels` (`cropArea`, `cropHandle`, `tree*`).
- `DatePicker` `granularity` (`day` | `week` | `month` | `year`): picks snap to
  whole periods, the trigger label is formatted per period, and single mode uses
  month/year grids. `showNavigation` adds previous/next period buttons
  (`labels.previous` / `labels.next`); `variant="pill"`, `weekStartsOn` and
  `yearRange` are new. Defaults are unchanged.
- `Rating`, `TagInput`, `SearchInput` (optional `debounceMs`), `TreeSelect`
  (single / multiple) and `Cascader` — promoted from the filter bar, with
  `labels` / `classNames` and a `pill` variant where the shape matters.

- `ScrollArea` `fade`: shadcn `scroll-fade` on the viewport, **on by default**
  (`true` / `"x"` / `"y"` / edge). `false` opts out. Utilities come from
  `@publikit/ui/utilities.css`.

- `ScrollArea` `scrollbar` visibility: `overlay` (default, thumb on hover/scroll),
  `hidden` (no thumb), `always`. `viewportRef` / `viewportClassName` for the
  scrollable node. Native overflow chrome that must not show an OS scrollbar
  uses the `no-scrollbar` utility.
- `ScrollArea` `orientation`: `vertical` (default), `horizontal`, or `both` —
  which overlay axes to mount. Boards that pan sideways use `horizontal` / `both`.
  `contentClassName` styles the Content slot (e.g. `h-full` so nested columns
  can height-lock).

## 0.1.0-beta.0

### Added

- `MultiSelect` option list is now an accessible listbox: `role="listbox"` +
  `aria-multiselectable`, `role="option"` + `aria-selected` per option, roving
  tabindex and Arrow / Home / End navigation that skips disabled options.
- `DEFAULT_MULTI_SELECT_LABELS` and `resolveMultiSelectLabels` exports so label
  defaults are inspectable instead of inlined.
- `toggleArrayValue` re-export (canonical source: `@publikit/utils`).

### Fixed

- `MultiSelect`: caller `classNames` overrides no longer lose to variant styling.
  Badge corner radius used to be appended after the merge, so `classNames.badge`
  could not change it.
- `MultiSelect` `variant="pill"`: wrapped badges were clipped because the trigger
  kept a fixed height and `overflow-hidden`. The variant now uses
  `h-auto min-h-8` + `overflow-visible`.
- `MultiSelect`: `clearIcon` no longer inherits `clearButton` classes.

### Changed

- `MultiSelect` variant and badge-tone overlays hold only what differs from the
  defaults, and `resolveMultiSelectClassNames` merges every slot in one pass.
  Callers passing a `variant` no longer need to pre-resolve class names.
- Coordinated beta release: version aligned to `0.1.0-beta.0` across all
  `@publikit/*` packages (pre-1.0.0).
- Internal dependencies target `@publikit/hooks@^0.1.0-beta.0` and
  `@publikit/utils@^0.1.0-beta.0`.
- Published to npm with dist-tag **`beta`**.
- Migrated shadcn primitives from Radix to **Base UI** (`@base-ui/react`); removed
  all `@radix-ui/*` direct dependencies (2026-07-12).
- Toast path: `Toaster` / `sonnerToast` are Sonner-backed; apps use `import { toast } from 'sonner'` (compat `useToast` removed);
  `SonnerToaster` / `sonnerToast` remain aliases. Mount a single `<Toaster />`.
- Removed `VisuallyHidden`; use a visible `DialogTitle` or `className="sr-only"` instead.
- Align unused ui primitives with shadcn **base-nova**: `aspect-ratio`, `breadcrumb`,
  `drawer` (`@base-ui/react/drawer`, drop `vaul`), `form`, `menubar`, `navigation-menu`,
  `pagination`.
- Align mid-usage ui primitives with shadcn **base-nova**: `resizable`, `accordion`,
  `context-menu`, `chart`, `input-otp`, `hover-card`, `radio-group`.
- Align ranks 25–29 ui primitives with shadcn **base-nova**: `sheet`, `slider`,
  `toggle` / `toggle-group` (Radix `type` + string `value` compat), `carousel`,
  `command`. `DialogContent` gains optional `showCloseButton` for command palettes.
- `Drawer` defaults to responsive placement (mobile bottom / desktop right),
  **non-modal** (no backdrop; page stays interactive), floating inset + rounded
  panel (not full-bleed). Desktop side drawers align to the app main content
  shell (`--layout-header-height` / `--layout-shell-inset`) and default to max
  **22rem** (overridable via `--drawer-content-width` /
  `--drawer-content-max-width`). Replaces app `Sheet` call sites;
  `showCloseButton` mirrors previous Sheet close control.
- ScrollArea viewport contract: `data-slot="scroll-area-viewport"` /
  `SCROLL_AREA_VIEWPORT_SLOT`.

## 1.1.4

### Fixed

- Pre-built `styles.css`: add `--spacing` to the inline theme so spacing-based
  utilities (`size-*`, `h-*`, `gap-*`, `[&_svg]:size-*`) are emitted during the
  CSS build. Without this, consumers that import only `@publikit/ui/styles.css`
  received Button size classes in JS but not the matching CSS rules,
  leaving Lucide icons at their intrinsic 24px size.
- `Button` icon sizing: move `[&_svg]:size-4` from the shared base styles into each
  `size` variant so `compact` and `icon-xxs` (`[&_svg]:size-3`) are not overridden
  in layered Tailwind setups.

## 1.1.2

### Added

- `Button` `compact` size: `h-6` toolbar buttons with `text-xs`, `gap-1.5`, and
  `[&_svg]:size-3` for icon+label controls in dense UI (filter bars, toolbars).

## 1.1.1

### Fixed

- `Button` `icon-xxs` size: use `h-3 w-3` with `[&_svg]:size-3` so icons no longer
  overflow the hit area (the previous `h-2 w-2` / `[&_svg]:size-2.5` combo conflicted
  with the default `[&_svg]:size-4` base styles in some Tailwind layer setups).

## 1.1.0

### Added

- `LanguageSelector` — accessible language picker (Popover + Command combobox)
  with optional flag display (`showFlag`), label modes (`display`: `name` |
  `code` | `both`), searchable list (`searchable`), and slot-aware styling via
  `classNames`, `labels`, and `slots` (same convention as other custom atoms).
- Exported types: `LanguageOption`, `LanguageSelectorDisplay`,
  `LanguageSelectorProps`, `LanguageSelectorClassNames`, `LanguageSelectorLabels`,
  `LanguageSelectorSlots`.

## 1.0.0

### Added

- Initial release of `@publikit/ui` as the Publikit L1 styled primitive package.
- shadcn/Radix UI primitives with pre-built `@publikit/ui/styles.css`.
- Publikit custom atoms: `ScrollButton`, `NavItem`, `Badge`, `BlurImage`,
  `FederatedBadge`, `FloatingActionButton`, `PullToRefreshIndicator`, and
  `LiveTimestamp`.
- Slot-aware extension surfaces on custom atoms via additive `classNames`,
  `slots`, `labels`, and stable `data-slot` attributes.
- Re-exports for canonical `@publikit/utils` `cn` and `@publikit/hooks`
  `useIsMobile`.
- Vitest coverage for custom atom APIs.

### Changed

- Package metadata now points to `packages/ui`.
- Radix/shadcn-related dependencies are refreshed for the initial release.
- L0 dependencies now target `@publikit/hooks@^1.0.1` and `@publikit/utils@^1.0.1`.
