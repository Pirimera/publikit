# @publikit/gridlayout

A grid of items people move and resize by dragging or with the keyboard, for dashboards and other pages made of widgets. The layout is plain data that the host saves.

## External packages

| Package | Installed by | License | Used for |
|---|---|---|---|
| `@ui-sdk/core` | This package | Apache-2.0 | `bindDrag`, auto-scroll and announcements; same pin as `@publikit/ui` |
| `@ui-sdk/react` | This package | Apache-2.0 | Turns the grid primitive into React parts |
| `react` | The app | MIT | Runtime of the components |
| `react-dom` | The app | MIT | Peer of `@publikit/ui`, whose theme this package draws with |

The layout rules follow [react-grid-layout](https://github.com/react-grid-layout/react-grid-layout) (MIT), and tests compare them with its 3.1.0 results. The code is our own and react-grid-layout is not installed.

## Usage

```tsx
import { useState } from 'react';
import {
  GridLayout,
  GridLayoutHandle,
  GridLayoutItem,
  readingOrder,
  type GridLayoutValue,
} from '@publikit/gridlayout';

const START: GridLayoutValue = [
  { i: 'sales', x: 0, y: 0, w: 8, h: 2, minW: 4 },
  { i: 'costs', x: 8, y: 0, w: 4, h: 2 },
];
const TITLES: Record<string, string> = { sales: 'Sales', costs: 'Costs' };

function Dashboard() {
  const [layout, setLayout] = useState(START);
  return (
    <GridLayout aria-label="Overview" value={layout} onValueChange={setLayout} rowHeight={80} gap={16}>
      {readingOrder(layout).map((id) => (
        <GridLayoutItem key={id} value={id} label={TITLES[id]} className="rounded-lg border bg-card">
          <GridLayoutHandle>⠿</GridLayoutHandle>
          {TITLES[id]}
        </GridLayoutItem>
      ))}
    </GridLayout>
  );
}
```

`onValueChange` runs once, when a move or a resize ends. Its second argument has the `item` a person changed, the `reason` (`drag`, `resize`, `move-key`, `resize-key`, `transfer` or `drop`) and `cancel()`. `onDraftChange` reports each step before that. A saved layout with gaps or bad numbers is shown closed up and inside the grid, without a call to `onValueChange`.

Render the items in `readingOrder(layout)`, as above, so the Tab key follows what people see. Keep `key` on each item and its state survives a move.

## Breakpoints

`ResponsiveGridLayout` keeps a layout for each width of the grid. It follows the grid itself, not the window, so it also works in a panel.

```tsx
import { useState } from 'react';
import {
  GridLayoutHandle,
  GridLayoutItem,
  ResponsiveGridLayout,
  readingOrder,
  type GridLayoutValues,
} from '@publikit/gridlayout';

const START: GridLayoutValues = {
  lg: [
    { i: 'sales', x: 0, y: 0, w: 8, h: 2 },
    { i: 'costs', x: 8, y: 0, w: 4, h: 2 },
  ],
};

function Dashboard() {
  const [layouts, setLayouts] = useState(START);
  return (
    <ResponsiveGridLayout aria-label="Overview" value={layouts} onValueChange={setLayouts}>
      {({ layout }) =>
        readingOrder(layout).map((id) => (
          <GridLayoutItem key={id} value={id} label={id}>
            <GridLayoutHandle>⠿</GridLayoutHandle>
            {id}
          </GridLayoutItem>
        ))
      }
    </ResponsiveGridLayout>
  );
}
```

| Prop | Meaning |
|---|---|
| `breakpoints` | The width a grid has to be wider than, for each name. Defaults to `lg` 1200, `md` 996, `sm` 768, `xs` 480, `xxs` 0 |
| `cols` | Columns, or columns at each breakpoint. Defaults to 12, 10, 6, 4 and 2. Pass it with your own `breakpoints`, which else get 12 |
| `rowHeight`, `gap` | As on `GridLayout`, or an object with one for each breakpoint |
| `value`, `defaultValue`, `onValueChange` | An object with a layout for each breakpoint. The details also have the `breakpoint` |
| `breakpoint` | Sets the breakpoint yourself, whatever the width is |
| `defaultBreakpoint` | The one before the grid is measured. Defaults to the widest |
| `onBreakpointChange`, `onWidthChange` | Run after the grid was measured, with the name or the width in pixels |

The other props are those of `GridLayout`. Keep `breakpoints` outside the component, so the layout isn't worked out again on each render.

A breakpoint without a layout shows the one of the next wider breakpoint that has one, else of the next narrower. Items keep their size and order as far as the columns allow. `onValueChange` adds a layout for a breakpoint once somebody moves something there. A change of width never calls it, and it ends a move that is going on.

To add or remove an item, change every saved layout:

```ts
const next = mapLayouts(layouts, (layout, name) =>
  addItem(layout, { i: 'notes', w: 4, h: 2 }, { cols: COLS[name], compactor: verticalCompactor }),
);
```

`useGridLayoutBreakpoint` gives any element a `ref` and returns its `breakpoint`, for a page that arranges more than the grid by width.

## Between grids

Put the grids in a `GridLayoutGroup` and give each a `name`. People then drag items from one to the other, or pick one up and press Page Down or Page Up to change the grid.

```tsx
import { useState } from 'react';
import {
  GridLayout,
  GridLayoutGroup,
  GridLayoutHandle,
  GridLayoutItem,
  GridLayoutSource,
  readingOrder,
  type GridLayoutValue,
} from '@publikit/gridlayout';

function Screen({ name }: { name: string }) {
  const [layout, setLayout] = useState<GridLayoutValue>([]);
  return (
    <GridLayout aria-label={name} name={name} value={layout} onValueChange={setLayout} className="min-h-80 content-start">
      {readingOrder(layout).map((id) => (
        <GridLayoutItem key={id} value={id} label={id}>
          <GridLayoutHandle>⠿</GridLayoutHandle>
          {id}
        </GridLayoutItem>
      ))}
    </GridLayout>
  );
}

function Screens() {
  return (
    <GridLayoutGroup>
      <GridLayoutSource label="Clock" item={() => ({ i: `clock-${crypto.randomUUID()}`, w: 2, h: 1 })}>
        Clock
      </GridLayoutSource>
      <Screen name="Lobby" />
      <Screen name="Hall" />
    </GridLayoutGroup>
  );
}
```

`GridLayoutSource` is a button that puts a new item on a grid. Its `item` has no `x` and `y`. A function makes one each time, so every item gets a key of its own.

- Keys have to be unique in the whole group. A grid refuses an item whose key it has.
- `canAccept(item, from)` on a grid says what may come in. A `disabled` grid takes nothing. `from` is `null` for a source.
- An item that is wider than the grid gets as wide as the grid. One with `isBounded` stays in its own.
- An empty grid has no height. Give it one, as above, or there is nothing to drop on.
- An item that changes grids is rendered anew, so state inside it is lost. Keep what has to survive in the host.

After a transfer `onValueChange` runs on both grids with the reason `transfer`, first on the one the item reached. When both layouts are in one state, use an updater, `setScreens((all) => ({ ...all, [name]: layout }))`, or the second call undoes the first. To save both at once, use `onTransfer` on the group. It runs before the two calls and has the `item`, `from`, `to`, `fromLayout` and `toLayout`. Its `cancel()` puts the item back and neither grid changes. So does `cancel()` in the grid the item reached.

In a `ResponsiveGridLayout` the item comes to or goes from every saved layout.

### What the browser drags

`dropItem` takes files, and elements with `draggable`. It runs as the drag comes in and returns the item to show, or `null` to refuse. The browser gives the data only at the end, so read it in `onValueChange`:

```tsx
<GridLayout
  value={layout}
  dropItem={(event) => (event.dataTransfer?.types.includes('Files') ? { i: crypto.randomUUID(), w: 3, h: 2 } : null)}
  onValueChange={(next, { reason, item, event }) => {
    if (reason === 'drop' && event instanceof DragEvent) upload(item, event.dataTransfer?.files[0]);
    setLayout(next);
  }}
/>
```

The browser has no keyboard way for this and touch often has none either. Use `GridLayoutSource` where you can, and offer a button next to `dropItem`.

## Parts

| Part | Role |
|---|---|
| `GridLayout` | The grid. `cols` (12), `rowHeight` (150), `gap` (10 or `[x, y]`), `maxRows`, `compactor`, `constraints`, `canMove`, `canResize`, `resizeHandles` (`['se']`), `dragFrom`, `dragThreshold` (3 pixels), `disabled`, `labels`, `placeholder`, and `name`, `canAccept` and `dropItem` for [items from elsewhere](#between-grids) |
| `ResponsiveGridLayout` | A `GridLayout` with a layout for each width. See [Breakpoints](#breakpoints) |
| `GridLayoutItem` | One item. `value` is the entry's `i`, `label` its name, `constraints` its own limits. `renderResizer` draws your own resize control |
| `GridLayoutHandle` | The button that moves its item. Without one, an item can't be moved from the keyboard |
| `GridLayoutResizer` | The control for one edge or corner. Items draw these themselves |
| `GridLayoutPlaceholder` | Marks where the item will land. Pass your own to `placeholder`, or `null` for none |
| `GridLayoutBackground` | Draws the empty cells. Put it before the items, and set its color with `className` |
| `GridLayoutGroup` | Lets items go between the grids inside it. `onTransfer`. See [Between grids](#between-grids) |
| `GridLayoutSource` | A button that puts a new item on a grid of its group. `item`, `label`, `disabled`, `labels` |

A layout entry has `i`, `x`, `y`, `w` and `h`, and may have `minW`, `maxW`, `minH`, `maxH`, `static`, `isDraggable`, `isResizable`, `isBounded` and `resizeHandles`. An entry's setting wins over the grid's, except that `disabled` and `static` always lock.

## Closing up

| `compactor` | What happens after a change |
|---|---|
| `verticalCompactor` (default) | Items move up |
| `horizontalCompactor` | Items move to the start of the row |
| `wrapCompactor` | Items flow like words in a line. Best with items of one height |
| `freeCompactor` | Items stay where they are put. What is in the way moves down, also when a grid gets fewer columns |
| `overlapCompactor` | Items may lie over each other |

Spread one to change it: `{ ...freeCompactor, preventCollision: true }` refuses a move onto another item. A compactor of your own needs `type` and `compact(layout, cols)`.

`constraints` limit every step: `aspectRatio(16 / 9)`, `snapToCells(2)`, `minSize(2, 2)`, `maxSize(6, 4)` and `containerBounds`, or an object with `position` and `size` functions. Pass them to the grid, or to one `GridLayoutItem` to limit that item after the grid's. A function gets the grid's measures and the `layout` as it was when the move started. Constraints hold what people do. A layout you pass in only has to fit the grid.

## Keyboard, touch and direction

- On a handle, Space or Enter picks the item up. The arrows move it to the next place that changes the layout. Space or Enter drops it. Escape puts it back, and so does moving the focus away.
- In a group, Page Down and Page Up take a picked-up item to the next and the previous grid of the page. A `GridLayoutSource` starts in the first grid that takes its item. After a drop the focus follows the item to its new grid, and stays on the source.
- On a resize control, the arrows change the size one cell at a time. Each press is a change of its own. Only one control per item is a tab stop: the bottom end corner when the item has it.
- A mouse or a pen drags from the handle, or from anywhere but the item's controls with `dragFrom="item"`. Mark other parts that should keep their press with `data-no-drag`. A finger always drags from the handle, so the page still scrolls.
- In a right to left page the first column is on the right. `e` and `w` mean the end and the start of the row.
- Screen readers hear each step. Pass `labels` to translate the text. `DEFAULT_GRID_LAYOUT_LABELS` has the English.

## Server rendering

Items sit on a CSS grid, so the server can render the layout and nothing needs the width of the page. The grid takes the width of its container.

The server doesn't know how wide a `ResponsiveGridLayout` will be. It renders `defaultBreakpoint`, and the browser measures the grid before it paints a client render. Someone with another width sees the server's layout until React has loaded, so pass the likely breakpoint when the request tells you, for example that it comes from a phone.

## Layout functions

`@publikit/gridlayout/core` has the rules without React, for a server or a test. The main entry exports them too: `moveItem`, `resizeItem`, `addItem`, `removeItem`, `arrangeLayout`, `fitLayout`, `sortLayout`, `readingOrder` and `layoutRows`. They return a new layout and keep the entries that didn't change. Fields they don't know stay on the entry. `overlaps` says whether two boxes share a cell. `cellsToPixels` and `pixelsToCells` turn a box into pixels and back, for a drawing behind the grid or a pointer over it. `breakpointAt` and `layoutAt` say what a responsive grid shows at a width.

```ts
import { addItem, verticalCompactor } from '@publikit/gridlayout/core';

const options = { cols: 12, compactor: verticalCompactor };
const next = addItem(layout, { i: 'notes', w: 4, h: 2 }, options);
```

## Coming from react-grid-layout

A saved layout works as it is.

| react-grid-layout | Here |
|---|---|
| `layout`, `onLayoutChange` | `value`, `onValueChange`. It runs for what people do, never on mount |
| `children` matched by `key` | `GridLayoutItem` with `value` |
| `width`, `WidthProvider`, `useContainerWidth` | Not needed. `onWidthChange` reports it |
| `Responsive`, `ResponsiveGridLayout` | `ResponsiveGridLayout`, with the same default breakpoints and columns |
| `layouts`, `onLayoutChange(layout, layouts)` | `value`, `onValueChange(layouts, { breakpoint })` |
| `onBreakpointChange(breakpoint, cols)` | `onBreakpointChange(breakpoint)` |
| `useResponsiveLayout` | `useGridLayoutBreakpoint` with `layoutAt` |
| `margin`, `containerPadding` | `gap`, and padding on the grid with `className` |
| `draggableHandle` | `GridLayoutHandle`, or `dragFrom="item"` for the whole item |
| `draggableCancel` | `data-no-drag`. Buttons, links and fields keep their press already |
| `isDraggable`, `isResizable` on the grid | `canMove`, `canResize` |
| `onDragStart`, `onDrag`, `onResizeStart`, `onResize` | `onDraftChange` |
| `onDragStop`, `onResizeStop` | `onValueChange` with `reason` |
| `dragConfig.threshold` | `dragThreshold`, for resizing too |
| `constraints` on a layout item | `constraints` on its `GridLayoutItem`, so the layout stays plain data |
| `calcGridItemPosition`, `calcXY`, `calcWH` | `cellsToPixels`, `pixelsToCells` |
| `collides` | `overlaps` |
| `resizeHandle` | `renderResizer` with a `GridLayoutResizer` |
| `noCompactor`, `noOverlapCompactor` | `freeCompactor`, `overlapCompactor` |
| `GridTransferProvider`, `transferConfig` | `GridLayoutGroup`, with `name` and `canAccept` on each grid |
| `dropConfig`, `onDropDragOver`, `droppingItem` | `dropItem`, or `GridLayoutSource` for something on your own page |
| `onDrop` | `onValueChange` with the reason `drop` and the `event` |
| `GridBackground` | `GridLayoutBackground`, inside the grid and with the grid's own sizes. Its cells have no round corners |
| `transformScale`, `positionStrategy` | Not needed. The scale is measured |

Some results differ on purpose:

- With `freeCompactor` and `wrapCompactor` items never end up over each other or over a static item.
- A move into a static item can push the others to a different place.
- A change that needs more than `maxRows` is refused.
- Layouts made for a breakpoint aren't saved until somebody changes them, so they keep following the wider one. Their items follow the order of the page, not of the saved list. Static items keep their row unless another static one is there.
- A hidden grid keeps its breakpoint instead of going to the narrowest.
