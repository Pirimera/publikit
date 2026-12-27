# UI SDK migration runbook (`@publikit/ui`)

These notes map the previous wrappers to UI SDK and record the behaviour checked during migration. For the current version see [the package manifest](../package.json) and [update guide](./UI_SDK_UPDATES.md).

- **Migration version** · `@ui-sdk/core` and `@ui-sdk/react` at `0.1.0-beta.23`.
- **Reference** · Read the component page in `@ui-sdk/react/docs/` before changing a wrapper.

## Foundation (Phase 0, done)

- **Layer order** · Declare `@layer ui-sdk` first to let application styles override the injected CSS. Publikit omits `@ui-sdk/core/web.css`.
- **Tests**: `@publikit/ui/testing` exports `installUiSdkDomStubs()`. It enables `__UI_SDK_STRICT__` (dev warnings become errors) and stubs the popover, animation, geometry and `ResizeObserver` APIs that jsdom lacks. Call it from each Bun test preload that renders the real `@publikit/ui`. jsdom has no top layer and no placement, so verify stacking and placement in the browser.
- **Regression suite**: `__tests__/ui-sdk-overlays.test.tsx` covers Escape order for a select inside a dialog, a menu action inside a dialog, tooltip naming of an icon trigger, a toast over a modal, RTL tabs and the agent allowlist. Keep it passing through every phase.

## Non-popup primitives (Phase 1, done)

Migrated: separator, label, progress, avatar, checkbox, switch, radio-group, slider, toggle, toggle-group, tabs, collapsible, accordion, button, breadcrumb, pagination, scroll-area, action-toolbar. `toolbar.tsx` moved in Phase 3 because its items are Tooltip and Menu triggers.

- **`data-slot` belongs to UI SDK parts**, including the element passed via `render`; UI SDK reads it for behaviour. Never set a custom `data-slot` on a part (Button, Label, ScrollArea, Tabs…). Select by role, by a class, or by an element the wrapper owns (e.g. `fab-wrapper`).
- **Prop types**: every wrapper exports `XProps = React.ComponentProps<typeof Primitive>`. Inferred types leak `RenderProp`/`PartProps` and fail with TS2883.
- **Tabs** default to `activation="automatic"` (arrow keys select). Tabs and RadioGroup `onValueChange` can emit `null`; the wrappers drop it so consumers keep a non-null `T`.
- **Button**: `onClick(event, details)`; ref is `HTMLButtonElement`; an `onClick` that returns a Promise marks the button pending (`aria-disabled`) until it settles. No `nativeButton` prop.
- **Checkbox** indeterminate is `checked="indeterminate"`.
- **Slider**: thumbs sit inside the track; the commit callback is `onValueCommit`; there is no edge alignment, so the control has inline padding.
- **ScrollArea**: `ScrollBar` is no longer exported — pass `orientation="horizontal" | "both"` to `ScrollArea`. Scrollbars show via `data-visible`.
- **Dead Radix selectors** (`data-[state=active|checked|open]`) never matched under Base UI. Phase 1 moved them to `data-[selected]`, `data-[checked]` and `[data-open]`.

## Forms and inputs (Phase 2, done)

Migrated: `input`, `textarea`, `search-input` (InputGroup + InputClear). New: `NumberInput`, `PasswordInput`, `Field` (+ Label, Description, Error, Set, Legend, Group). Deleted: `form.tsx` / `form-context.ts`; `react-hook-form` is no longer a base peer.

- **Input / Textarea**: `value` is a string; `onValueChange(value, details)` with `details.reason` (`input-change`, `clear-press`, `reset`, `imperative`); native `onChange` still fires. Textarea grows with `autoResize`. In tests fire `input` events — UI SDK ignores a synthetic `change`.
- **NumberInput**: `value: number | null`; clearing emits `null`, min/max clamp on commit, typed text is formatted for the page locale (grouping). Required field: `onValueChange={(next) => { if (next !== null) setX(next); }}` — an empty field reverts on blur. Optional field: `(next) => setX(next ?? undefined)`. Drop `Math.max` / `|| fallback` guards.
- **PasswordInput** replaces every hand-rolled `type="password"` + Eye button. Its toggle and the NumberInput steppers take names from `UiLabels` (`showPassword`, `increment`, `decrement`, `clear`).
- **Field instead of RHF `Form*`**: no production code used `FormItem` / `FormControl`; forms are `Label` + control with manual errors. `Field` links label, description and error (`aria-describedby`, `aria-invalid`) for any control and needs no form library. Set `invalid` on `Field`; `FieldError match` shows a custom message.
- **Optional Select**: no sentinel `"none"` item. Pass `value={x || null}` and put `<SelectClear />` beside the trigger (`<div className="flex items-center gap-1"><SelectTrigger className="min-w-0 flex-1" />…<SelectClear /></div>`); it shows only while a value is set and emits `null`. Keep an item only when "none" is a real choice (group by: none, no recurrence).
- **Mentions in a textarea**: `ActivityComposer` runs its `@` list on UI SDK Trigger Menu — filtering, arrow keys, Enter and inserting `@name ` are built in; the host passes the full `mentionCandidates` and gets `onMentionSelect` as a notification. `onKeyDown` is not forwarded while the list is open. The list does not open in jsdom (caret measurement), so its behaviour is checked in a browser, not in Vitest.
- **OTPInput** (`OTPInput*` from `@publikit/ui`, was `InputOTP*` on the `input-otp` library) wraps UI SDK OTP Input: `value` / `onValueChange` (no `onChange`), `onValueCommit` when every slot is filled, `pattern` is `"digits"` / `"letters"` / `"alphanumeric"` or a per-character regular expression. `passwordManagerPolicy="block"` (default) sets `autocomplete="off"`, `"allow"` sets `one-time-code`. **To do when [vercel-labs/ui#1777](https://github.com/vercel-labs/ui/issues/1777) ships**: `block` must again set `data-1p-ignore`, `data-lpignore="true"`, `data-bwignore` and `data-form-type="other"` on the input. UI SDK forwards only `id`, `autoFocus` and `aria-*` to it today, so password managers may still show their widget on an emailed code.
- **TagInput stays a composition over `Input`**: Token Input is a contenteditable mixing text and tokens (mentions, files), not a list of plain tags.

## Leaf popups and menus (Phase 3, done)

Migrated: `tooltip`, `info-tooltip`, `hover-card`, `popover`, `select`, `dropdown-menu`, `context-menu`, `menubar`, `navigation-menu`, `command`, `toolbar`; atoms `multi-select` (Combobox `multiple`), `language-selector` (Command in Popover), `tree-select` (Tree in Popover), `cascader` (nested Menu). Deleted: `DropdownMenuPortal`, `ContextMenuPortal`, `MenubarPortal`, `NavigationMenuPositioner`, `CommandDialog` (no consumers), `cmdk`.

- **Top layer, no portal**: popups render where they are declared; there is no Portal, Positioner or `z-index`. Placement props (`side`, `align`, `sideOffset`, `alignOffset`) live on Content. `anchor` takes a `getBoundingClientRect()` object, not a RefObject. There is no flip control (`avoidCollisions`).
- **Tooltip**: no `TooltipProvider`; tooltips group on their own. Content is always rendered (hidden), so tests query by role, not by presence. Strict mode throws when the trigger is a natively disabled button — use `focusableWhenDisabled` on our `Button`, or `aria-disabled` on a native button.
- **Select**: `value` is `string | null`; `null` means nothing selected. `''` is a real value, so never use `''` as "none".
- **Menu items**: run actions in `onSelect(event)` — keyboard Enter does not fire `onClick`. `event.preventDefault()` keeps the menu open. The event is native, so `stopPropagation()` does not stop React ancestors' `onClick`: never put a menu inside a clickable card. Use the stretched-link pattern: wrap the title in `StretchedButton` (`@publikit/ui`; its `::after` covers the `relative` card) and keep other controls as siblings with `relative z-10` (see `CatalogCard`, `InboxList`, `MediaCard`, `TaskCard`). `ItemActions` carries `relative z-10` itself and no longer stops clicks, so its host must not be a clickable element. `InboxList` owns its row control and puts `renderActions` beside it. Card layouts pass `renderItem(item, { selected, onSelect, controlProps })` to the host.
- **Escape on the page**: a popup that handles Escape prevents it, so a page-level `keydown` listener returns on `event.defaultPrevented` (topology canvases, `CallRoom`). Never sniff the DOM for an open `[role="dialog"]`.
- **Menu structure**: a `*Label` must sit inside a `*Group`; `*CheckboxItem` needs a `value`; destructive items use the `destructive` prop (`data-[destructive]`). A radio group may contain a submenu (Cascader relies on it).
- **Command**: `value` is an identity key; search matches the text, `label` and `keywords` — use `value={id} label={name}`. `CommandEmpty` and `CommandStatus` go outside `CommandList`; `CommandGroupLabel` replaces `heading`. For server results pass `query` / `onQueryChange`, `filter={false}` and `status` on the root; React Query keeps owning the fetch (`useAsyncOptions` is not used). Inputs and triggers need an accessible name (`aria-label`) or strict mode throws.
- **MultiSelect** is Combobox `multiple`: chips, a filter input, clear and toggle. Its empty text is `labels.empty` (rulebuilder `noMultiSelectMatches`, filtersbar `noMatches`).
- **TreeSelect**: single mode selects and closes on press (`onAction`), branches expand from the chevron; multiple mode uses `checkable` with `checkStrategy="independent"`, and a row press toggles its check.
- **Cascader**: branches are submenus, a leaf commits and closes. The breadcrumb, `labels.root` and `classNames.breadcrumb` are gone, and so is filtersbar `root`.
- **FloatingToolbar**: root is UI SDK `Toolbar` — one tab stop, arrow keys between items. Items are `ToolbarButton` (styled with `buttonVariants`), so menu and tooltip triggers join the roving focus. Name it with `labels.toolbar`.
- **NavigationMenu**: `NavigationMenu` renders its own `NavigationMenuViewport`; sizes come from `--viewport-width` / `--viewport-height`, panels animate with `data-motion`, the current link is `data-current`.

## Toast (Phase 4, done)

`ui/sonner` is replaced by `ui/toast`; `sonner` and the unused `next-themes` are gone. Import `toast` and `Toaster` from the `@publikit/ui/toast` entry (not the root barrel), so hooks stay light and tests mock one module. Mount a single `<Toaster />`.

- **Region**: a top-layer `ToastRegion` at bottom-end, so toasts stay above modal dialogs. It is named by `labels.notifications` (`common:toast.region`) and F6 moves focus into it. The stack uses `--toast-*` variables and `data-front` / `data-expanded`.
- **Calls**: `toast.message(msg)` → `toast(msg)`; action `onClick` → `onAction`. `className` and `icon` options do not exist. Every default toast has a close button unless `dismissible: false`.
- **Loading → result**: pass the id from `toast.loading()` to `toast.success(msg, { id })` / `toast.error(msg, { id })` and the toast updates in place.
- **Custom content**: `toast({ ..., data: { content } satisfies ToastCustomData })` renders `content` instead of the default card. Keep `title` / `description` set so screen readers still get text.
- **Types**: `toast` is typed as the Publikit-owned `ToastApi` (`ToastOptions`, `ToastAction`, `ToastType`, `ToastDismissReason` in `src/toast.ts`), so no UI SDK type reaches consumers. A new UI SDK toast option must be added there before apps can use it.
- **Test mocks**: `vi.mock('@publikit/ui/toast', ...)`. When code calls `toast()` directly, make the mock callable: `toast: Object.assign(vi.fn(), { success: vi.fn(), ... })`.

## Modals and drawers (Phase 5, done)

`dialog`, `alert-dialog` and `drawer` run on UI SDK (`sheet` is removed — a side panel is a `Drawer`, with `modal` when it must block the page); `ExpandableDrawer` and the image picker dialog follow through the wrappers.

- **Exports**: `DialogPortal`, `AlertDialogPortal` and `DrawerPortal` are gone. `*Overlay` stays as the styled `Backdrop`. `DialogContent` keeps `showCloseButton` / `closeButtonLabel`; the close button is named by `labels.close`. `showOverlay={false}` drops the backdrop for an `inline` surface.
- **Centering**: dialog content is a top-layer popover `div` whose runtime reset sets `inset: auto`. `dialogSurfaceClassName` (shared by Dialog and AlertDialog) adds `fixed inset-0 h-fit m-auto`; any custom surface must place itself too.
- **AlertDialog**: `AlertDialogAction` / `AlertDialogCancel` are `AlertDialogClose` with `value="confirm"` / `"cancel"`. Initial focus is the first close part (Cancel). `event.preventDefault()` in the action's `onClick` keeps the dialog open, e.g. for async confirm.
- **Drawer**: `swipeDirection` → `side` (`top` / `right` / `bottom` / `left`, physical). The default stays non-modal, closing on an outside press; `modal` renders a backdrop. Slots: `drawer-content` (was `drawer-popup`), the scrolling `drawer-body` inside it, and a decorative `drawer-grip` (bottom drawers only, `showSwipeHandle` to override). UI SDK owns `translate` and the backdrop opacity — never style them. Nested drawers scale with `--drawer-stack`.
- **Outside press**: pressing in a modal layer above the drawer (a sibling confirm dialog) no longer closes the drawer.
- **Focus-trapped card over a usable page**: `Dialog modal="trap-focus"` + `DialogContent inline showOverlay={false}` inside a `PersistentLayer`. Focus cycles inside the card, the page stays clickable, closing restores focus. To act on the first Escape even when a child popup (a tooltip) is open, handle it in `onKeyDownCapture` on the content.
- **Persistent surfaces**: `PersistentLayer` (`@publikit/ui`) is a `popover="manual"` div bound with UI SDK `bindPersistentLayer`. It stays above modals and is never made inert; popups opened inside it show above it. It cannot itself enter fullscreen (an open popover), so `CallRoom` fullscreens an inner element. A layered `[data-slot="persistent-layer"]` rule resets the popover UA box; utilities override it.

Closed in beta.26: [vercel-labs/ui#1787](https://github.com/vercel-labs/ui/issues/1787), the ExpandableDrawer leaving its edge while it expanded. Measured in Edge at 0px, before 425px (EN) and 756px (AR).

Open upstream gaps (tracked, not worked around):

- [vercel-labs/ui#1788](https://github.com/vercel-labs/ui/issues/1788): the toast region is a persistent layer bound at app start, so a `PersistentLayer` mounted later draws over toasts. Fixed: checked in Edge with beta.26, a toast stays on top of a `PersistentLayer` opened after it.
- Not filed yet: Carousel never settles in RTL when the slides rest one pixel away from their snap point: `scrollLeft` stays at 1, the carousel snaps again, and with reduced motion that recurses until `Maximum call stack size exceeded`. A negative margin on `CarouselContent` (`-ms-3` with `ps-3` slides) causes it. Space slides with `gap-*` and a `calc()` basis instead; that settles at 0. Seen in Edge with beta.26.
- Not translatable from outside, so English in every language: the empty part of `DateInput` / `TimeInput` ("Empty"), the value text of the image cropper and its role description, and the colour descriptions of the Color Picker. They belong to [vercel-labs/ui#686](https://github.com/vercel-labs/ui/issues/686), which upstream keeps as a feature request.
- Not filed yet: Color Picker `channel-input` commits with reason `input-commit` on its `change` Event, while the dev vocabulary check allows only Focus/Keyboard events for that reason. Development builds warn; under `__UI_SDK_STRICT__` it throws, so the colorpicker RGB field test switches strict off around that one `change`.
- Not filed yet: Color Picker `swatch-item` is keyed by `value` only (its slot has no `id` prop, though the duplicate-key error says "Give each an id"), so two swatch lists under one root cannot share a color. `@publikit/colorpicker` gives each list its own root over the same value.

## Replacements and custom atoms (Phase 6, done)

Migrated: `calendar`, `date-picker`, `carousel`, `resizable`, `rating`, `number-scrubber`, `multi-toggle`; new `image-cropper` and `tree` wrappers; new `listbox` wrapper; sibling packages `@publikit/colorpicker`, `@publikit/imagepicker` and `@publikit/filebrowser` and `activity-timeline`. Dropped: `@daypicker/react`, `embla-carousel-react`, `react-resizable-panels`, `react-image-crop`.

- **Locale loading** · Wait for the language bundle before switching the active locale. This keeps date segments and calendar labels in sync.
- **DatePicker** bounds are `min` / `max`; segments follow the page locale order (TR day.month.year, AR right to left).
- **Resizable**: a number size is a percent; a string carries its unit (`'24%'`, `'240px'`). Saved layouts keep their stored values.
- **Colorpicker** is one UI SDK Color Picker root (`format="hex"`) with composite parts (`ColorPickerPopover`, `ColorPickerTrigger`, `ColorPickerContent`, `ColorPickerField`, `ColorPickerInputGroup`) instead of variants, styled through the `ColorPicker*` parts of `@publikit/ui`. `ColorPickerContent` forwards the `PopoverContent` placement props and caps its height at `--available-height`, because the SDK flips but does not shift a tall popup along the main axis. The root keeps the hue on greys, so the package holds no HSVA state; `onChange` always emits hex and `format` only picks the fields. RGB / HSL channels and each swatch list sit in a nested root over the same value. Color math comes from `@ui-sdk/core/color` (tints mix in oklab). Value text (`aria-valuetext`) stays English until [vercel-labs/ui#686](https://github.com/vercel-labs/ui/issues/686) ships; names come from `labels`.
- **Image Cropper** (`ImageCropper*` + `cropImage` from `@publikit/ui`): the crop is an `ImageCrop` in natural pixels. UI SDK's first crop is 4/5 of the image, so the image picker replaces it on `details.reason === 'image-load'` with `largestCenteredCrop`. Selection and handles are named by `labels.cropArea` / `labels.cropHandle(position)`. **Imagepicker** is composite (`ImagePicker` + Trigger / Content / Presets / Upload / Crop): upload is `FilePicker` (dropzone + accept/maxSize); presets are a `Listbox`.
- **Image crop** stays in source pixels; rotation and flip happen on export, so free-angle rotation is kept (the crop view shows the unrotated image).
- **Tree** (`Tree*` from `@publikit/ui`) localizes its live announcements (`labels.treeExpanded`, `treeCollapsed`, `treeLoading(label)`, `treeLoadFailed(label)`, `treePending`). For a navigation tree, use `Tree mode="none"`: `current` sets `aria-current="page"` and expands ancestors, folders load through `loadChildren`. `@publikit/filebrowser` is a flat list, not a tree: it uses `Listbox` (manual activation; Enter opens a folder or confirms the selected file).
- **Activity timeline**: the list body is UI SDK Timeline — one tab stop, ArrowUp/ArrowDown/Home/End between events, Tab into controls inside. `ActivityTimelineEntry` is the `TimelineItem`; the comment author or event phrase is its `TimelineTitle`, the time its `TimelineTime` (`dateTime` prop). `TimelineTitle` throws outside an item and a nested item joins the parent's roving set, so `replies` content opts out of the entry scope. `showConnector` is gone; the connector hides with `data-last`.
- **SortableList** (`SortableList*` from `@publikit/ui`) is our own primitive: `ui/sortable-list-primitive.ts` is a `definePrimitive` over `createReorder`, `ui/sortable-list.tsx` its `createParts` and styles. The handle picks its item up, so a row's other controls need no `stopPropagation`. Render the items from the root's `order` (it follows the draft while an item moves) and style the picked-up row with `data-[grabbed]`; `--drag-x` / `--drag-y` are applied while a pointer drags. Neighbours jump instead of sliding, and the dragged row is clipped by a scroller (no `preview` yet). Item props use kind `"string"`: kind `"key"` throws in the React adapter at beta.23.
- **SortableTree** (`SortableTree*` from `@publikit/ui`) is the tree counterpart, a `definePrimitive` over `createTreeReorder` in `ui/sortable-tree-primitive.ts`. Rows come flat as `{ key, depth }` in reading order and only the rows on screen take part; `onValueChange` details carry `key`, `parent` and `index`, which is what an owner that stores `parentId` + order needs. The dragged row is its own placeholder (rows reorder live, nothing is translated), so it works on table rows: the primitive sets no role and the hidden instructions are portalled to the body, because a `<span>` beside a `<tbody>` is invalid. `preview` adds a dragged copy and edge scrolling for a tree that scrolls. An item never takes another's children: a first child with siblings below cannot go out a level by itself. `createTreeReorder` is `@experimental` upstream. Checked in Chromium on the website, LTR and RTL: subtree move, in and out a level, Escape, keys, table rows, preview.
- **SortableLists** (`SortableLists*` from `@publikit/ui`) is for items that move between lists as well as inside one, a `definePrimitive` over `createTransfer` in `ui/sortable-lists-primitive.ts`. It is what a two-level structure with rules needs: `accepts(key, list)` keeps a group out of a group, which `createTreeReorder` cannot say (it only has `maxDepth`). The keyboard, the draft, the commit and the announcements are `createTransfer`'s. The pointer drag is ours, built from `bindDrag`, `bindDragPreview`, `createAutoScroll` and the public `grab` / `moveTo` / `drop` / `cancel`: `transfer.pointerdown` picks the list nearest the pointer by its box, and a list nested in another's item ties with the one around it, so here the innermost list under the pointer wins. Because `drop` always reports `move-key`, the primitive rewrites the reason to `drag` for a pointer drop. `SortableListsTarget` takes a drop for a list that is not rendered (a collapsed group) and calls `onTargetDrop`; it is pointer only. Rows move live, so a list that gains the item grows under the pointer. Re-check on a UI SDK bump whether `createTransfer` resolves nested lists itself; then the drag can go back to `transfer.pointerdown`.
- **Drag and drop** · The migration removed `@dnd-kit`. Use `SortableList` for one list, `SortableTree` for nested items, `SortableLists` for transfers between lists with rules and `DragDrop` for a drop target such as a folder.
- **DragDrop** (`DragDrop*` from `@publikit/ui`) is for dropping an item onto something else (a file onto a folder), not for ordering. UI SDK has no such behaviour at beta.23, so `ui/drag-drop-primitive.ts` composes its building blocks: `bindDrag` (threshold, Escape, swallowed click), `bindDragPreview` (the copy, `data-drag-preview`) and `createAutoScroll`. Targets register their element in `bind`; the target under the pointer is the innermost registered ancestor of `elementFromPoint` that `canDrop` accepts, and it gets `data-over`. Pointer only: there is no keyboard path and nothing is announced, so the owner offers the move another way. `bindDragPreview` is `@experimental` upstream.
- **VirtualList** (`@publikit/ui`) adapts `createVirtualizer` from `@ui-sdk/core`. The measured row contains the gap so a change in spacing triggers `ResizeObserver`. Keep the React key stable across measurement changes. The table shares the lower-level virtual window and manages its grid cells separately. Verify measurements in a browser after SDK upgrades.
- **KanbanBoardView** (`@publikit/views`) drags on `createTransfer` (was `@dnd-kit`): `views/kanban-board-primitive.ts` is a `definePrimitive` with `column` and `item` slots. Only the pointer goes through it; the card's select button keeps Space / Enter, so the keyboard move stays Shift+Arrow from `state.controlProps` and `transfer.keydown` is not wired. UI SDK draws the dragged copy (`data-drag-preview`, styled with `data-[drag-preview]:` classes on the card wrapper, so there is no overlay render), marks the original `data-dragging`, swallows the click that ends a drag and scrolls near edges. The column the card sits in during a drag is `data-over`. Announcements come from `KanbanBoardLabels.card*`; `getItemLabel` names the card. `createTransfer` is `@experimental` upstream. Checked in Chromium on the website: move across columns, reorder, Escape, click after a drag.
- **Timeline** (`@publikit/timeline`) moves, resizes and draws bars on `createSpans` (was its own pointer and key code): `timeline/src/timeline-chart-primitive.ts` is a `definePrimitive` with `track` (one per item row) and `span` slots, in days from the window's first day. New with it: resize from either end, Escape cancels a drag, a drag threshold keeps a click a click, edge scrolling, announcements (`labels.barPutBack` for a cancelled drag). Changed: Shift+Arrow on a bar now moves its end a day (was: move a week), and a bar cannot leave the window in one go, because `createSpans` keeps every span inside `min`..`max`. A bar the window cuts is passed cut; only the change in view is applied to its real dates, and the cut end has no handle. Two things `createSpans` has no option for: a bar keeps its row (the primitive restores the track while rendering a drag and forwards only Left / Right to `spans.keydown`, so no row change and no Delete), and a drawn span is handed to the owner instead of being added (`set` returns `false` for `draw`). Keyboard creation from a row label stays the package's own code: `createSpans` draws by pointer only. `createSpans` is `@experimental` upstream. Checked in Chromium on the website, LTR and RTL: move, resize both ends, Escape, locked bar, arrow keys, draw by drag and by click.
- **Default `aria-label` in wrappers**: destructure it and pass `aria-label={ariaLabel ?? fallback}`. Spreading props after the default lets an explicit `aria-label={undefined}` erase it (fixed in carousel, resizable, cropper).
- **Live-region tests**: `setAnnouncer` is not exported from `@ui-sdk/core`. Announcements land in `[data-ui-sdk-announcer]` 100 ms later; assert with `waitFor`.

## `asChild` sweep and dependency drop (Phase 7, done)

- **Composition**: `asChild` is gone; every call site uses `render` (`<PopoverTrigger render={<Button />} />`). `src/lib/as-child.ts`, `WithAsChild` and `mergeAsChild` are deleted; `WithNodeChildren` moved to `lib/node-children.ts`. An element passed as `render` keeps its own props and children (they win over the part's), and its `ref` is merged with the part's.
- **Trigger props are elements**: a component that forwards a caller's trigger to `render` types it `ReactElement`, not `ReactNode`. Pass the ref to the trigger directly.
- **Plain `render` wrappers** (`Marker`, `BubbleContent`, `AttachmentTrigger`, `BreadcrumbLink`) use `renderElement` + `mergeProps` from `@ui-sdk/react/primitive` and set their `data-slot` / `data-variant` explicitly (Base UI's `useRender` derived them from `state`).
- **Vendored**: `shadcn` (a CLI with 32 runtime dependencies, used only for `shadcn/tailwind.css`) is gone; its `no-scrollbar`, `scroll-fade` and `shimmer` utilities moved to `src/styles/utilities.css` with the MIT notice. Its `data-open` / `data-checked` / `data-orientation` custom variants had no consumer and were not carried over, and neither were the dead `accordion-*` keyframes.
- **Removed**: `@base-ui/react`, `@shadcn/react` (its `MessageScroller` had no consumer; chat-style lists use `ScrollArea` with `stickToEnd`), `components.json`, `.base-ui-disable-scrollbar` CSS, the `shadcn` agent skill, `BASE_UI_MIGRATION.md`, `SHADCN_UPDATES.md` (now [UI_SDK_UPDATES.md](./UI_SDK_UPDATES.md)) and `.migration/`.
- **Removed later**: `input-otp`; `OTPInput` is on UI SDK. The password manager ignore attributes wait for [vercel-labs/ui#1777](https://github.com/vercel-labs/ui/issues/1777) (see Forms and inputs).

## Spike findings (browser, Chromium, `dir` ltr + rtl)

| Scenario | Result |
|----------|--------|
| UI SDK dialog + UI SDK select/menu/tooltip/toast | Works: every popup sits above the dialog, each Escape closes only the top layer, exit animations run |
| Base UI dialog + UI SDK select/popover/tooltip/toast | Works: popups overflow the dialog and stay clickable, focus stays in the dialog |
| UI SDK dialog + Base UI select/tooltip + Sonner toast | **Broken**: the Base UI listbox renders behind the top-layer dialog, and the Sonner toast is dimmed and unclickable under the backdrop |
| RTL tabs + `side="start"` menu + select | Works: ArrowLeft moves to the next tab, the start-side menu opens on the right (`data-side="right"`) |
| UI SDK side drawer + nested dialog | Works: the dialog dims the drawer, Escape closes only the dialog, focus returns inside the drawer |

Popups and toast (Phases 3–4) must be on UI SDK before any modal (Phase 5) moves to the top layer.

Gotchas:

- **Dialog centering**: dialog content is a popover `div` whose runtime reset sets `inset: auto`, so it lands top-left. Every Dialog/AlertDialog wrapper must position explicitly (`fixed inset-0 h-fit m-auto`, or its own fixed placement).
- **Popup backgrounds**: Menu, Select, Combobox and Date Picker content keep the browser popover border, padding and background. Wrappers must set them.
- **Clickable cards**: popup events bubble through DOM parents. Never nest a popup inside a clickable card or row — render it as a sibling.
- **Strict mode** catches missing accessible names (e.g. a `DrawerHandle` without `aria-label`). Fix the markup, never disable strict.

## Component map

Every component imports from its own entry (e.g. `import { Select, SelectContent } from "@ui-sdk/react/select"`); `@ui-sdk/react` has no root import. UI SDK has no `Portal` or `Positioner` parts: popup content renders in the top layer and takes placement props itself (`side`, `align`, `sideOffset`, `alignOffset`, `collisionPadding`).

| Publikit wrapper | UI SDK parts | Publikit export → UI SDK part (export names stay) |
|------------------|--------------|-----------------|
| `dialog`, `alert-dialog` | `Dialog` / `AlertDialog`: Trigger, Content, Backdrop, Title, Description, Close | `*Overlay` → `Backdrop`; `*Portal` deleted |
| `drawer` | Drawer, Trigger, Content, Backdrop, Handle, Title, Description, Close, Outlet, Shortcut | `DrawerSwipeHandle` → decorative `drawer-grip` (`DrawerHandle` is a named button for snap points) |
| `dropdown-menu`, `context-menu`, `menubar` | Menu, Trigger, ContextTrigger, Content, Item, ItemIcon, ItemIndicator, Items, CheckboxItem, RadioGroup, RadioItem, Group, GroupLabel, Separator, Shortcut, Sub, SubTrigger, SubContent | `DropdownMenu*` → `Menu*`; `DropdownMenuLabel` → `MenuGroupLabel` |
| `select` | Select, Trigger, Value, ValueIcon, Content, List, Items, Item, ItemText, ItemIcon, ItemIndicator, Group, GroupLabel, Separator, Label, Input, Clear, Empty, Status, SelectAll, Arrow | |
| `popover` | Popover, Trigger, Content, Title, Description, Close, Arrow, Shortcut | |
| `tooltip` | Tooltip, Trigger, Content, Arrow, Shortcut | trigger is named from its content when icon-only |
| `hover-card` | HoverCard, Trigger, Content, Arrow | |
| `tabs` | Tabs, List, Tab, TabIcon, Panel, Indicator | `TabsTrigger` → `Tab`, `TabsContent` → `Panel` |
| `accordion` | Accordion, Item, Header, Trigger, Panel | `AccordionContent` → `Panel` |
| `collapsible` | Collapsible, Trigger, Panel | `CollapsibleContent` → `Panel` |
| `scroll-area` | ScrollArea, Viewport, Content, Scrollbar, Thumb, Corner, ScrollToEnd | |
| `slider` | Slider, Control, Track, Indicator, Thumb, Value | |
| `sonner` → `toast` | `toast`, `createToaster`, `ToastRegion`, Toast Title/Description/Action/Close; `OverlayHost` from `@ui-sdk/react/overlays` | See Toast |

## `data-slot` map

UI SDK parts own `data-slot` and override any value passed in. Check existing selectors against this table when upgrading.

| Previous (shadcn / Base UI) | UI SDK | Consumers to update |
|--------------------------|--------|---------------------|
| `scroll-area`, `scroll-area-viewport` | same | none |
| `select-trigger`, `select-content`, `select-item` | same | none |
| `slider-thumb` | same | none |
| `drawer-popup` | `drawer-content` (+ inner `drawer-body`) | drawer selectors |
| `drawer-swipe-handle` | `drawer-grip` | drawer selectors |
| `dropdown-menu-*` | `menu-*` | wrappers only |
| `tabs-trigger`, `tabs-content` | `tabs-tab`, `tabs-panel` | wrappers only |
| `accordion-content` | `accordion-panel` | wrappers only |

Other observed UI SDK slots: `drawer-viewport`, `drawer-title`, `scroll-area-content/scrollbar/thumb`, `select-value`, `select-form-input`, `slider`, `slider-control/track/indicator/thumb-input/input`, `tabs`, `tabs-list`, `accordion`, `accordion-item/header/trigger`.

Custom components keep their own slot names.

## State attribute map

| Base UI | UI SDK | Notes |
|---------|--------|-------|
| `data-open` / `data-closed` | same | |
| `data-starting-style` / `data-ending-style` | same | |
| `data-side`, `data-align`, `data-orientation`, `data-disabled`, `data-highlighted`, `data-checked`, `data-unchecked`, `data-selected` | same | |
| `data-popup-open` (trigger) | `data-open` on the trigger | menu, popover, select, drawer triggers |
| `data-panel-open` (accordion/collapsible trigger) | `data-open` | |
| `data-active` (tab) | `data-selected` | tab and its panel |
| `data-swipe-direction`, `data-swipe-axis` | `data-side` (physical edge) | swipe direction comes from `side` |
| `data-nested-drawer-open`, `data-nested-drawer-swiping` | `--drawer-stack` (number) | style parents with `calc(1 - var(--drawer-stack) * k)` |
| `data-snap-points` | `data-expanded` at the largest snap point | |
| `data-swiping` | same | |

## CSS variable map

| Base UI | UI SDK | Files |
|---------|--------|-------|
| `--anchor-width`, `--anchor-height`, `--available-width`, `--available-height`, `--transform-origin` | same | 17 files, no change |
| `--accordion-panel-height`, `--collapsible-panel-height` | same | |
| `--popup-width`, `--popup-height` (navigation menu) | `--viewport-width`, `--viewport-height` | `ui/navigation-menu.tsx` only |
| `--drawer-swipe-progress`, `--drawer-swipe-strength` | `--drawer-progress`, `--drawer-dim` | `ui/drawer.tsx` only |
| — | `--keyboard-inset`, `--drawer-expand`, `--drawer-stack` | new drawer inputs |

## Drawer contract

UI SDK `Drawer` covers `ui/drawer.tsx` and `ExpandableDrawer`: `side`, snap points, nested stacking through `--drawer-stack`, `dismissible={false}` + `onDismissAttempt` for unsaved forms, and `details.reason === "swipe"`. Keep the ExpandableDrawer contract: width transition (see #1787 above), no early return when `!open`, and swipe fill starting past the shell inset (`after:` offset by `--drawer-inset-*`; ExpandableDrawer sets `--bleed: 0`).

## `*Portal` exports

Remove portal wrappers. Popup content renders in the top layer. Use `PersistentLayer` for controls that must remain usable over a modal.
