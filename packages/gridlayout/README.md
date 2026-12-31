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

`onValueChange` runs once, when a move or a resize ends. Its second argument has the `item` a person changed, the `reason` (`drag`, `resize`, `move-key` or `resize-key`) and `cancel()`. `onDraftChange` reports each step before that. A saved layout with gaps or bad numbers is shown closed up and inside the grid, without a call to `onValueChange`.

Render the items in `readingOrder(layout)`, as above, so the Tab key follows what people see. Keep `key` on each item and its state survives a move.

## Parts

| Part | Role |
|---|---|
| `GridLayout` | The grid. `cols` (12), `rowHeight` (150), `gap` (10 or `[x, y]`), `maxRows`, `compactor`, `constraints`, `canMove`, `canResize`, `resizeHandles` (`['se']`), `dragFrom`, `dragThreshold` (3 pixels), `disabled`, `labels`, `placeholder` |
| `GridLayoutItem` | One item. `value` is the entry's `i`, `label` its name, `constraints` its own limits. `renderResizer` draws your own resize control |
| `GridLayoutHandle` | The button that moves its item. Without one, an item can't be moved from the keyboard |
| `GridLayoutResizer` | The control for one edge or corner. Items draw these themselves |
| `GridLayoutPlaceholder` | Marks where the item will land. Pass your own to `placeholder`, or `null` for none |

A layout entry has `i`, `x`, `y`, `w` and `h`, and may have `minW`, `maxW`, `minH`, `maxH`, `static`, `isDraggable`, `isResizable`, `isBounded` and `resizeHandles`. An entry's setting wins over the grid's, except that `disabled` and `static` always lock.

## Closing up

| `compactor` | What happens after a change |
|---|---|
| `verticalCompactor` (default) | Items move up |
| `horizontalCompactor` | Items move to the start of the row |
| `wrapCompactor` | Items flow like words in a line. Best with items of one height |
| `freeCompactor` | Items stay where they are put. What is in the way moves down |
| `overlapCompactor` | Items may lie over each other |

Spread one to change it: `{ ...freeCompactor, preventCollision: true }` refuses a move onto another item. A compactor of your own needs `type` and `compact(layout, cols)`.

`constraints` limit every step: `aspectRatio(16 / 9)`, `snapToCells(2)`, `minSize(2, 2)`, `maxSize(6, 4)` and `containerBounds`, or an object with `position` and `size` functions. Pass them to the grid, or to one `GridLayoutItem` to limit that item after the grid's. A function gets the grid's measures and the `layout` as it was when the move started. Constraints hold what people do. A layout you pass in only has to fit the grid.

## Keyboard, touch and direction

- On a handle, Space or Enter picks the item up. The arrows move it to the next place that changes the layout. Space or Enter drops it. Escape puts it back, and so does moving the focus away.
- On a resize control, the arrows change the size one cell at a time. Each press is a change of its own. Only one control per item is a tab stop: the bottom end corner when the item has it.
- A mouse or a pen drags from the handle, or from anywhere but the item's controls with `dragFrom="item"`. Mark other parts that should keep their press with `data-no-drag`. A finger always drags from the handle, so the page still scrolls.
- In a right to left page the first column is on the right. `e` and `w` mean the end and the start of the row.
- Screen readers hear each step. Pass `labels` to translate the text. `DEFAULT_GRID_LAYOUT_LABELS` has the English.

## Server rendering

Items sit on a CSS grid, so the server can render the layout and nothing needs the width of the page. The grid takes the width of its container.

## Layout functions

`@publikit/gridlayout/core` has the rules without React, for a server or a test. The main entry exports them too: `moveItem`, `resizeItem`, `addItem`, `removeItem`, `arrangeLayout`, `fitLayout`, `sortLayout`, `readingOrder` and `layoutRows`. They return a new layout and keep the entries that didn't change. Fields they don't know stay on the entry. `overlaps` says whether two boxes share a cell. `cellsToPixels` and `pixelsToCells` turn a box into pixels and back, for a drawing behind the grid or a pointer over it.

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
| `width`, `WidthProvider`, `useContainerWidth` | Not needed |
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
| `transformScale`, `positionStrategy` | Not needed. The scale is measured |

Some results differ on purpose:

- With `freeCompactor` and `wrapCompactor` items never end up over each other or over a static item.
- A move into a static item can push the others to a different place.
- A change that needs more than `maxRows` is refused.

The package has no breakpoints, no drops from outside the grid and no moves between two grids.
