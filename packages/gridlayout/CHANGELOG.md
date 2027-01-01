# Changelog

## 2.2.0

### Patch Changes

- Updated dependencies [f72d254]
  - @publikit/ui@2.2.0
  - @publikit/utils@2.2.0

## 2.1.0

### Minor Changes

- f557a4b: Add `@publikit/gridlayout`: a grid of items people move and resize by dragging or with the keyboard. It reads layouts saved by react-grid-layout and has the same ways of closing up. `ResponsiveGridLayout` keeps a layout and a number of columns for each width of the grid. `GridLayoutGroup` lets people take items from one grid to another, and `GridLayoutSource` adds new ones. `dropItem` takes files and other things the browser drags, and `GridLayoutBackground` draws the empty cells. The rules are also in `@publikit/gridlayout/core`, without React.
  
  ```tsx
  <GridLayout aria-label="Overview" value={layout} onValueChange={setLayout}>
    <GridLayoutItem value="sales" label="Sales">
      <GridLayoutHandle>⠿</GridLayoutHandle>
    </GridLayoutItem>
  </GridLayout>
  ```

### Patch Changes

- Updated dependencies [baa3c83]
  - @publikit/ui@2.1.0
  - @publikit/utils@2.1.0

## 2.0.0

The package joins the shared version here. It was not published at 2.0.0. The first version on npm is 2.1.0.

## 2.0 migration notes

The package is new, so there is nothing to upgrade. The README maps react-grid-layout names to this package. See the [migration guide](../../docs/migration.md) for the other packages.
