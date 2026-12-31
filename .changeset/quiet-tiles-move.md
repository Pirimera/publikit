---
"@publikit/gridlayout": minor
---

Add `@publikit/gridlayout`: a grid of items people move and resize by dragging or with the keyboard. It reads layouts saved by react-grid-layout and has the same ways of closing up. `ResponsiveGridLayout` keeps a layout and a number of columns for each width of the grid. `GridLayoutGroup` lets people take items from one grid to another, and `GridLayoutSource` adds new ones. `dropItem` takes files and other things the browser drags, and `GridLayoutBackground` draws the empty cells. The rules are also in `@publikit/gridlayout/core`, without React.

```tsx
<GridLayout aria-label="Overview" value={layout} onValueChange={setLayout}>
  <GridLayoutItem value="sales" label="Sales">
    <GridLayoutHandle>⠿</GridLayoutHandle>
  </GridLayoutItem>
</GridLayout>
```
