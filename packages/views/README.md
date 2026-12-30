# @publikit/views

Multi-view layouts for lists of `{ id }` items. Content
cards, the content detail panel and the players are
[`@publikit/media`](../media/README.md); work-item cards are `@publikit/ui`'s
`WorkItemCard`.

| Export | What |
|--------|------|
| `CardView`, `ListView`, `TableView`, `InboxView`, `ActivityView`, `CalendarView`, `KanbanBoardView` | The layouts |
| `InboxList` | The inbox row layout on its own, for a host with a persistent panel such as a map |
| `ViewSelectionBar`, `ViewState` | The bulk bar, and the layout state (`sort`, columns, density, grouping) a host stores. `EMPTY_VIEW_STATE` is the empty value |
| `DEFAULT_*_LABELS` | English copy of each component, to spread under a translation |

## Quick start

Install `@publikit/views` from npm. Pin the other Publikit packages you import to the same version. Follow the [Tailwind 4 setup](../ui/README.md#styles-tailwind-v4)
and import `@publikit/views/styles.css` after `@publikit/ui/styles.css`.
The host owns the height, theme tokens and any classes passed through slots.

```tsx
import { WorkItemCard } from '@publikit/ui';
import { ListView, type InfiniteScrollConfig } from '@publikit/views';

type Story = { id: string; title: string };

export function Stories({ items, paging }: { items: Story[]; paging?: InfiniteScrollConfig }) {
  return (
    <div style={{ height: 360 }}>
      <ListView
        items={items}
        renderItem={(story, state) => <WorkItemCard {...state} title={story.title} />}
        emptyMessage="No stories"
        infiniteScroll={paging}
      />
    </div>
  );
}
```

Pass `hasNextPage` and `onLoadMore` in `infiniteScroll` on card, list, table, inbox and activity. Use `agendaPagination` on the calendar agenda. The agenda owns its scroll area. Month and week grids use the supplied date range.
Return the request promise to report rejection. With TanStack Query, pass
`fetchNextPage` as `onLoadMore` and forward both `isFetchingNextPage` and
`isFetchNextPageError`. An empty filtered page can still load the next page.
A failure keeps the existing rows and pauses loading until the user retries.
Set `errorLabel` and `retryLabel` on the paging object for translated messages.
Set `enabled: false` to suspend pagination.

## Choosing a layout

The host declares an allowed set of layouts, checks access and stores the active
id. Use `satisfies Record<Layout, () => ReactNode>` to check that every offered
layout has an implementation. Render only the active one. Keep preview ids,
checked ids and table preferences above the switch if they should survive it.
Pass the props each layout requires directly. Compose maps and summaries in
the host, using `InboxList` or `StatCard` as appropriate.

The [switch layouts example](../../catalog/demos/recipes/switch-layout.demo.tsx)
shows four record layouts and a summary over one dataset.

## External packages

| Package | Installed by | License | Used for |
|---|---|---|---|
| `@ui-sdk/core` | This package | Apache-2.0 | `createTransfer` for the board and `createSelection` for ranges |
| `@ui-sdk/react` | This package | Apache-2.0 | Selection parts |
| `lucide-react` | The app | ISC | Icons |
| `react` | The app | MIT | Runtime of the components |
| `react-dom` | The app | MIT | Peer of `@publikit/ui`, which this package draws with |

## What the host passes

There is no provider. Each component takes what it shows, with English and
neutral defaults:

- Pass each layout its own partial `labels` object. For example, pass
  `labels={{ month: formatMonth }}` to `CalendarView`.
- Use `formatRelative` and `formatAbsolute` for activity timestamps.
- Supply `getDate` to the calendar and activity layouts. List, table and inbox
  accept a host `groupBy` function. `dateGroupId` turns a date into a group id
  such as `today` or `yesterday`. Invalid dates and null map to `undated`.
- `selection` (`selectedIds`, `onSelectionChange`) on card, list, table, board,
  inbox, activity and calendar. Opening an item preserves all checkmarks.
  Without an open action a click toggles membership. Shift extends the
  selection from the anchor and Ctrl/Cmd toggles membership. Render `ViewSelectionBar` above the layout and pass bulk actions to its `actions` slot. `j` / `k`
  move focus. Checked and the open item are separate: `state.checked` and
  `state.selected`.

## Slots instead of domain imports

- `syncSlot` on card, list, table, activity and inbox: the host's "new items" control.
- Card, list, activity, calendar and board layouts pass `renderItem(item, state)`.
  Bind `state.onSelect`, `state.selected` and `state.controlProps` to the item's
  own control. These props use `ItemControlProps` from `@publikit/ui` and mark the primary button for keyboard focus. Both `WorkItemCard` and `MediaCard` accept these props. Keep
  menus and other actions beside the control so pressing them cannot open the item.
- `KanbanBoardView` shows an item only in the column `getItemColumnId` names (an item without one is left out: map it to a column yourself). A column's chip (`color`) and card tint (`surfaceClassName`) are classes written out in the host's source.
- `KanbanBoardView` only makes the card draggable; like the other views it takes `onItemSelect` and `selectedItemId`. `controlProps` carries the card button's keys: bare arrows and Home / End move focus between cards (a neighbouring column keeps the row and skips empty columns; left / right follow `dir`), Shift + arrows move the card (`aria-keyshortcuts`); the click that ends a drag selects nothing, and the drag preview is a copy of the card's markup, not a second `renderItem`. Pass `getItemLabel` to name the card in the drag announcements (default: the card's text). Focus returns to the card after a keyboard move to another column.
- `ListView` is only `renderItem` rows. Columns, sorting and the column picker are `TableView`; a cell is `render` or `value`. Sort is a list (`TableSortState[]`): a click replaces it, Shift-click adds a field.
- `ListView`, `InboxList` and `ActivityView` share one internal list for grouping, navigation and selection. Together with `CardView` they use `VirtualList` from `@publikit/ui` to measure rows and keep focused and selected items mounted. A card row holds one line of the responsive grid. `TableView` shares refresh and paging behavior, and uses `DataTable` for grid virtualization.
- `TableView` shares column order and widths across all groups, including groups you collapse and reopen. To persist these settings across visits, pass `columnOrder` and `columnWidths` and save updates from `onColumnOrderChange` and `onColumnWidthsChange` in the host.
- `DataTable` is a grid: one Tab stop, arrows move between cells, Enter or Space opens the row. Column headers reorder, resize and sort. A host stores `ViewState` itself.
- `CalendarView` defaults to `layout="agenda"`. `month` and `week` are grids; dragging an item calls `onItemDateChange`, and Shift+Left/Right moves it one day in the visual direction. Both preserve local time. Only items with valid dates in the current view participate in keyboard navigation and selection.
- `KanbanBoardView` can collapse a column (`collapsedColumnIds`), show a WIP count (`column.limit`), split cards into swimlanes (`getSwimlane` / `swimlanes`) and park unknown columns in `unassignedColumn`. `onItemMove` receives the lane as its fourth argument. Update `items` in the host to commit a move, including any optimistic update or rollback. The SDK uses host column ids for a board without swimlanes. An agent cannot move a card into or out of a collapsed column. Column cards scroll in `VirtualList`.
- `CardView` grids the host's `renderItem(item, state)`. The card draws its own selection.

## Inbox rows

`InboxView` lays out the list and a preview of the current item. A different item id resets the preview and its scroll position. Keep drafts that must survive a switch in the host, keyed by id. Use
`InboxList` when the adjacent panel belongs to the host. Both own the row
control, keyboard navigation, checked state display and current-item indicator.
Supply static content in `renderItem`, an accessible name in `getItemLabel`
and independent buttons or menus in `renderActions`. Optional `getItemTone`
returns `background` and `accent` classes from the host's source.

```tsx
<InboxView
  items={stories}
  selectedItemId={openId}
  onItemSelect={story => setOpenId(story.id)}
  selection={{ selectedIds: checkedIds, onSelectionChange: setCheckedIds }}
  getItemLabel={story => story.title}
  renderItem={story => <strong>{story.title}</strong>}
  renderActions={story => <StoryMenu story={story} />}
  renderPreview={story => <StoryPreview story={story} />}
/>
```

## Opening a detail panel

The host owns the route, detail content, navigation order and panel lifecycle.
Pass `selectedItemId` and `onItemSelect` to the view. A host using
`ExpandableDrawer` from `@publikit/ui` can keep the last record until
`onOpenChangeComplete(false)`. Use `findViewItemControl(id, viewRoot)` to
restore focus within that view. Provide a focusable fallback for filtered or
unmounted items. Each row carries `data-view-item` with the item id.

Keep view IDs, icons and translations in your application. Use stable IDs so
saved view preferences still work after a language change.
