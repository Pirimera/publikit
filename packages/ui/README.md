# @publikit/ui

Styled parts on UI SDK for Publikit applications, components built from them,
and theme CSS. Import `cn` from `@publikit/utils` and `useIsMobile` from
`@publikit/hooks`. The terms (part, component, primitive, slot) are in
[the Publikit README](../../README.md#terms).

- **React 19.2+** · **Node 24+** · **TypeScript** · **Tailwind CSS v4**
- Workspace imports resolve TypeScript source. Archives expose ESM and declarations.
- Behaviour, keyboard, focus and ARIA come from UI SDK (`@ui-sdk/react` +
  `@ui-sdk/core`, exact pin) — no Radix or Base UI.

## Agent access

Use the opt-in [agent bridge](./docs/AGENT.md) for scoped reads and verified actions. The root import stays independent of the bridge.

## Features

- **Accessible** - Keyboard, focus and screen reader names for every control; a control in a
  `Field` takes the field's label
- **Typed** - Every public prop type is exported
- **Extensible Components** - Components expose `classNames`, `slots`,
  `labels`, and stable `data-slot` attributes where useful
- **Tree-Shakeable** - Only import what you use

## Forms and dates

Inside a named `Field`, `TagInput`, `TreeSelect`, `Cascader` and `LanguageSelector` submit
their selected values with the form. Use `FormData.getAll(name)` for tags and multiple
selections. Draft text and disabled controls contribute no entries. Disabling a field
also closes its open picker.

For a server-rendered weekly `DatePicker`, pass `locale` or `weekStartsOn` to show
the intended week from the first paint. With neither, the server uses Monday and
the client adopts the page language after hydration. An explicit `navigationUnit`
different from `granularity` shifts the range without expanding it to whole periods.

`getTodayValue` should be a pure function. With date bounds, the picker checks its
result to decide whether to enable Today. The button is disabled when the result
falls entirely outside the bounds. A range crossing a bound ends at the last allowed
day or starts at the first allowed day.

## Installation

Install `@publikit/ui` from npm. Pin all direct Publikit dependencies to the same version.

The app installs the peers listed under [External packages](#external-packages).
Add `recharts` only if you use the Chart components (`@publikit/ui/chart`).

### Styles (Tailwind v4)

Import Tailwind once and add the package entry in your application stylesheet.

```css
@layer ui-sdk, theme, base, publikit, components, utilities;
@import "tailwindcss";
@import "@publikit/ui/styles.css";
@import "@publikit/ui/palette.css";
@custom-variant dark (&:where(.dark, .dark *));
```

Keep the `@layer` line first: it puts the styles UI SDK adds at run time below
every other layer. Without it they can win over the classes here.

The UI entry registers its own class sources, base resets, semantic tokens,
`tw-animate-css` and custom utilities. Each additional visual package supplies
its own `styles.css`. Import them in dependency order. With `@publikit/cli` installed,
`publikit styles filtersbar` prints the list for FiltersBar.
Omit the optional palette if your host supplies the theme.

`@publikit/ui/utilities.css` is the source of `scroll-fade`, `shimmer`, and
`no-scrollbar` (vendored from shadcn/ui under MIT). `ScrollArea` applies
`scroll-fade` on the viewport by default (`fade={false}` to opt out). Do not add
another copy of those utilities. State variants use the bracket form
(`data-[open]:`, `data-[orientation=vertical]:`).

Define the semantic CSS variables on `:root` and `.dark` (HSL components,
e.g. `--background: 0 0% 100%`) so theme tokens resolve, or import
`@publikit/ui/palette.css` after `styles.css` for the publikit brand palette
(light and dark; see [`../brand`](../../brand/README.md)). Required groups:

- **Core:** `--background`, `--foreground`, `--border`, `--input`, `--ring`,
  `--radius`, and a colour with its `-foreground` pair for each of `--primary`,
  `--secondary`, `--tertiary`, `--muted`, `--accent`, `--destructive`,
  `--popover` and `--card`
- **Surface (Button):** `--surface-1`, `--surface-2`,
  `--surface-3`, `--surface-hover`
- **Sidebar surfaces (navigation rails and side panels):** `--sidebar-background`,
  `--sidebar-foreground`, `--sidebar-primary`, `--sidebar-primary-foreground`,
  `--sidebar-accent`, `--sidebar-accent-foreground`, `--sidebar-border`,
  `--sidebar-ring`
- **Status (Badge count; Dynamic Bar tones):** `--success`,
  `--success-foreground`, `--warning`, `--warning-foreground`, `--badge`,
  `--badge-foreground`

The names follow the shadcn/ui theming convention. To keep the default surfaces
and customise the primary action, add these overrides after the palette import.

```css
/* Override just the primary action and focus ring. */
:root {
  --primary: 172 74% 24%;
  --primary-foreground: 0 0% 100%;
  --ring: var(--primary);
}

.dark {
  --primary: 170 66% 65%;
  --primary-foreground: 172 74% 10%;
  --ring: var(--primary);
}
```

Toggle the `dark` class on the document root to switch themes for the page
and any popups rendered under `body`.

`@publikit/ui` intentionally ships styled defaults. Composite UI modules in
L2 packages are migrating to the same styled, token-driven model while keeping
their `classNames` APIs as escape hatches.

### Import style

Use **named imports** so bundlers can tree-shake unused code. Prefer:

```tsx
import { Button, Badge } from '@publikit/ui';
import { cn } from '@publikit/utils';
```

Avoid importing the whole package if you only need a few exports:

```tsx
import * as Ui from '@publikit/ui'; // may pull the entire package
```

## External packages

| Package | Installed by | License | Used for |
|---|---|---|---|
| `@ui-sdk/react` | This package | Apache-2.0 | Behaviour, keyboard, focus and ARIA of the parts |
| `@ui-sdk/core` | This package | Apache-2.0 | Drag, reorder, layer and virtual list behaviours for our own primitives |
| `class-variance-authority` | This package | Apache-2.0 | Variant classes of the parts |
| `date-fns` | This package | MIT | Date formatting and locales |
| `tw-animate-css` | This package | MIT | Enter and exit animation utilities |
| `lucide-react` | The app | ISC | Icons |
| `react` | The app | MIT | Runtime of the components |
| `react-dom` | The app | MIT | Portals |
| `tailwindcss` | The app | MIT | Compiles the style entries |
| `recharts` | The app, optional | MIT | Charts in `@publikit/ui/chart`; only for that entry |

## Custom Components

### Badge

A flexible badge component for displaying counts, status, or labels. Supports number formatting (99+), absolute positioning, and various sizes.

```tsx
import { Badge } from '@publikit/ui';

<Badge value={5} variant="count" />
<Badge value={100} variant="count" /> // Displays "99+"

// Absolute positioned (for icon overlays)
<div className="relative">
  <Icon />
  <Badge value={12} variant="count" position="top-end" />
</div>
```

`position` is logical — `top-start`, `top-end`, `bottom-start`, `bottom-end` (or
`inline`, the default) — so overlays flip in RTL. `TrayBar` uses
the same corner names.

## Parts

Styled [UI SDK](https://ui-sdk.dev) parts and plain building blocks:

`Accordion`, `Alert`, `AlertDialog`, `Attachment`, `Avatar`, `Breadcrumb`, `Bubble`, `Button`, `Calendar`, `Card`, `Carousel`, `Checkbox`, `Collapsible`, `Command`, `ContextMenu`, `Dialog`, `DragDrop`, `Drawer`, `DropdownMenu`, `Field`, `HoverCard`, `ImageCropper`, `Input`, `Kbd`, `Label`, `Marker`, `Message`, `MessageScroller`, `NavigationMenu`, `NumberInput`, `OTPInput`, `Pagination`, `PasswordInput`, `Pill`, `Popover`, `Progress`, `RadioGroup`, `ResizablePanelGroup` / `ResizablePanel` / `ResizableHandle`, `ScrollArea`, `Select`, `Separator`, `Skeleton`, `Slider`, `SortableList`, `SortableLists`, `SortableTree`, `Switch`, `Table`, `Tabs`, `Textarea`, `Toggle`, `ToggleGroup`, `Tooltip`, `Tree`

Subpaths: `toast` / `Toaster` from `@publikit/ui/toast`; `ChartContainer`,
`ChartTooltip`, `ChartLegend` (Recharts) from `@publikit/ui/chart`;
`installUiSdkDomStubs()` for jsdom test setups from `@publikit/ui/testing`.

```tsx
import { Button, Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, Input } from '@publikit/ui';
import { cn } from '@publikit/utils';
```

`Dialog` and `AlertDialog` have a `DialogBody` / `AlertDialogBody` part between
header and footer for the scrolling content.

> **Badge vs Pill:** `Badge` is for counts (`value`, `99+`), small status chips and overlays pinned to an icon corner (`position`). `Pill` is a plain text label (`default` / `secondary` / `destructive` / `outline`).

## Components

Components keep styled defaults while exposing the same extension concepts
used by the other Publikit packages:

- `classNames` for slot-level styling overrides.
- `slots` for replacing default icons or nested renderers.
- `labels` / formatter callbacks for accessible and localized copy.
- `data-slot` attributes for stable CSS and test selectors.

`LiveTimestamp` also takes `locale` (date-fns), `iconSize` and a `fallback`
for invalid dates.

## Composite Components

Styled, domain-free composites (copy via `labels` props or `UiLabelsProvider`):

- `UiLabelsProvider` / `useUiLabels` — translated defaults for built-in copy
  (close, expand, more actions, …), provided once at the root; a component's own
  `labels` / `aria-label` still win. A nested provider changes only the labels it names.
  Pass a memoised object.
- `ExpandableDrawer` + `DrawerSection` — side drawer that expands to full width
  (preference stored under `storageKey`), with header actions, `footer` and an `aside` pane.
  `closeOnOutsidePress`, `finalFocus` and `onKeyDown` pass to the drawer (a detail
  panel beside a list keeps itself open and sends focus back to the item).
- `PersistentLayer` — fixed surface that stays usable above every popup and modal.
- Pickers and inputs: `MultiSelect`, `MultiToggle`, `DatePicker` (single / range / multiple,
  day–year `granularity`, `showMonthYearSelect`, `showWeekNumbers`, `presets`, `allowInput` to type the date, `showTime`,
  `clearable`, `unavailable` days, form `name` and `required`), `SearchInput` (optional debounce), `TagInput`, `Rating`,
  `TreeSelect`, `Cascader`, `LanguageSelector`, `NumberScrubber`.
- Typed dates and files: `DateInput` (optional time), `TimeInput`, `FileInput` (trigger, drop
  zone, list), `FileTrigger` (a button that hands picked files to `onSelect`) and `FilePicker`
  (the same without a button, opened from a controller, for menu items). Use these
  instead of native `type="date"`, `"datetime-local"`, `"time"` and `"file"` inputs. An empty `FieldError` takes
  the text for a wrong date or time from `UiLabels.fieldError`.
- Navigation: `NavItem`, `QuickActionsBar` (a toolbar of links; a menu on mobile). The mobile bar is
  [`@publikit/bottomnavigation`](../bottomnavigation/README.md).
- `DataTable` uses stable row and column IDs to keep focus through sorting and reordering.
  Tab enters the grid once. Arrow keys move between cells and Shift + up/down extends a selection.
  On a sortable header, Enter sorts and Shift + Enter keeps the other sort fields. Space picks up
  or drops a column, left/right moves it, and Shift + left/right resizes it. In the selection
  column, Space or Enter toggles a row or, in the header, all rows. Custom controls keep their
  own tab order and keyboard behavior.
  Give the parent a bounded height for independent scrolling. To share a scroll area, pass the
  scrolling element as `viewport`. The table measures the space above its rows inside that element,
  including earlier groups in `@publikit/views` `TableView`. Use `Table` for static markup.
- Chrome: `PageHeader`, `InfoTooltip`, `FloatingToolbar`, `ActionToolbar`,
  `TrayBar`, `CatalogCard` / `CatalogGrid`, `TemplateGallery`, `StretchedButton`,
  `ProgressRing` (circular `Progress`; `value={null}` is indeterminate), `AnimatedWidth`.
- People: `AvatarGroup` — overlapping `Avatar`s with a named "+N" past `max`
  (`ringClassName` matches the surface; label from `avatarGroupMore`).
- Chat: `MessageScroller` (opens at the newest message and follows the end;
  `controller` from `createScrollAreaController()` to jump there), `Message`
  rows (`align`, `highlighted`), `Bubble` (`tail`, `BubbleMeta`, `BubbleQuote`,
  `BubbleActions`), `Attachment` and `Marker`. A bubble takes its side from its
  message and sets `--bubble-*` tones for what is inside it.
- Reactions: `ReactionChips`, `ReactionPicker`, `QUICK_REACTIONS` (labels in `UiLabels.reactions`).
  The activity feed is [`@publikit/activity`](../activity/README.md).

## Virtual lists

Use `VirtualList` in a bounded container. Supply a stable key when sorting or filtering.
The height estimate excludes the gap between rows. Each rendered row is measured
again when its contents change. The focused row stays mounted when scrolled away.

```tsx
<div className="h-96">
  <VirtualList count={items.length} estimateSize={64} gapPx={8} getKey={index => items[index].id}>
    {index => <Summary item={items[index]} />}
  </VirtualList>
</div>
```

Pass an existing `viewport` to share a scroll area with a header or footer.
Pass `null` until the viewport mounts and set `scrollMargin` to the header height.
Use `keep` for extra row indexes such as a keyboard destination.
For a grid, use `useGridColumnCount(max)` with `GRID_COLUMN_CLASSES[max]`
and render one grid row at a time. These follow the default Tailwind breakpoints.

## View States and Item Chrome

Building blocks shared by list/card views and plain pages (labels are props):

- `EmptyState` — dashed placeholder (`message`, `icon`, `action`).
- `LoadingState` — `grid` / `table` / `list` / `timeline` / `columns` / `spinner`
  skeletons; `label` is the text screen readers get from the `role="status"` region, and the visible spinner text.
- `CardSkeleton`, `CardGridSkeleton` — media-card shimmer placeholders.
- `WorkItemCard` (+ `WorkItemCardStat`) — a work-item card for boards and lists (`density="compact"` for a row):
  slots for `select`, `meta`, `indicator`, hover `actions`, body, `stats` and `people`; spread a view's
  `renderItem` state into it (`{...state}`).
- `StatCard` — one figure for a dashboard or overview page: `label`, a host-formatted `value`, `icon` with
  `tone`, `description`, `trend` (read aloud from `UiLabels.statTrendUp` / `statTrendDown`), `info`, `size`.
- `ItemActions` (+ `ItemAction`, `ItemActionsOptions`) — a toolbar of inline buttons and/or an
  overflow menu (one tab stop, arrow keys between them); `labels.toolbar` / `labels.more` name it
  (defaults in `UiLabels.itemActions`).
- `GRID_COLUMN_CLASSES`, `GRID_GAP_CLASSES`, `toGridColumnCount` — responsive
  card-grid classes.

## Hooks

Generic hooks live in `@publikit/hooks`:

```tsx
import { useIsMobile } from '@publikit/hooks';
```

Toasts come from the `@publikit/ui/toast` subpath (UI SDK Toast, top layer). Mount `<Toaster />` once near the root and call `toast` from anywhere:

```tsx
import { Toaster, toast } from '@publikit/ui/toast';

toast.success(t('saved'), { description: t('savedDescription') });
```

## Utilities

```tsx
import { cn } from '@publikit/utils';
```

## API Reference

See the TypeScript types for full API documentation. All types and interfaces are exported.

## Folder layout

Every part family and every component is a unit with its own folder:

```
src/
  parts/{name}/        a part family: {name}.tsx, its *-variants.ts, its *-primitive.ts, tests, index.ts
  components/{name}/   a component: {name}.tsx, helpers only it uses, tests, index.ts
  labels/              UiLabelsProvider and the UiLabels type
  internal/            what several units share and the package does not export
  styles/
  index.ts             `export *` from every unit, nothing else
```

- A unit's `index.ts` lists what it gives out. `src/index.ts` re-exports every
  unit except `chart`, `toast` and `virtual-window`, which are entry points of
  their own (`exports` in `package.json`).
- Import another unit through its folder (`../../parts/button`), never a file
  inside it. Something two units share without exporting it goes to
  `src/internal/`, not into an `index.ts`.
- Parts do not import components. Components may import parts and UI SDK parts.
- A test of one unit sits next to it. A test that spans units stays in
  `__tests__/`, where `public-api.test.ts` also locks the exported names: a
  deliberate API change updates `public-api.snapshot.txt` in the same commit.

ESLint enforces the import rules (`eslint.config.js`, the `@publikit/ui` blocks).

## Maintaining Parts

A `*-primitive.ts` is internal to its part folder and never exported. Compose
with the `render` prop (`<PopoverTrigger render={<Button />} />`); `cn` resolves
to `@publikit/utils` (not a local `lib/utils.ts`).

See [docs/UI_SDK_UPDATES.md](./docs/UI_SDK_UPDATES.md) for the version policy, bump
procedure and how to add a part.

## Publishing (maintainers)

See [release preparation](../../README.md#release-preparation).
