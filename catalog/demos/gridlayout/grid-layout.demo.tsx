import { useState, type ReactNode } from 'react';
import { GripVertical, Plus, X } from 'lucide-react';
import { Button, Switch, ToggleGroup, ToggleGroupItem } from '@publikit/ui';
import {
  GridLayout,
  GridLayoutHandle,
  GridLayoutItem,
  GridLayoutPlaceholder,
  GridLayoutResizer,
  ResponsiveGridLayout,
  addItem,
  aspectRatio,
  freeCompactor,
  horizontalCompactor,
  mapLayouts,
  overlapCompactor,
  readingOrder,
  removeItem,
  verticalCompactor,
  wrapCompactor,
  type GridLayoutLabels,
  type GridLayoutValue,
  type GridLayoutValues,
} from '@publikit/gridlayout';
import { defineDemo, usePreviewEnv, type LocaleCode } from '../../kit';

const LABELS: Record<LocaleCode, Partial<GridLayoutLabels>> = {
  en: {},
  tr: {
    move: (item) => `${item}: taşı`,
    resize: (item) => `${item}: boyutlandır`,
    moveInstructions:
      'Almak için Boşluk veya Enter’a basın. Ok tuşlarıyla taşıyın, Boşluk veya Enter ile bırakın, Escape ile vazgeçin.',
    resizeInstructions: 'Boyutu ok tuşlarıyla değiştirin.',
    grabbed: (item, column, row) => `${item} alındı, sütun ${column}, satır ${row}.`,
    moved: (item, column, row) => `${item}, sütun ${column}, satır ${row}.`,
    dropped: (item, column, row) => `${item} bırakıldı, sütun ${column}, satır ${row}.`,
    cancelled: (item, column, row) => `${item} yerine döndü, sütun ${column}, satır ${row}.`,
    resized: (item, columns, rows) => `${item}, ${columns} sütun, ${rows} satır.`,
    edge: (item) => `${item} daha ileri gidemez.`,
  },
  ar: {
    move: (item) => `نقل ${item}`,
    resize: (item) => `تغيير حجم ${item}`,
    moveInstructions: 'اضغط المسافة أو Enter للالتقاط، واستخدم الأسهم للنقل، ثم المسافة أو Enter للإفلات وEscape للإلغاء.',
    resizeInstructions: 'استخدم الأسهم لتغيير الحجم.',
    grabbed: (item, column, row) => `تم التقاط ${item}، العمود ${column}، الصف ${row}.`,
    moved: (item, column, row) => `${item}، العمود ${column}، الصف ${row}.`,
    dropped: (item, column, row) => `تم إفلات ${item} في العمود ${column}، الصف ${row}.`,
    cancelled: (item, column, row) => `عاد ${item} إلى العمود ${column}، الصف ${row}.`,
    resized: (item, columns, rows) => `${item}، الأعمدة ${columns}، الصفوف ${rows}.`,
    edge: (item) => `لا يمكن نقل ${item} أبعد من ذلك.`,
  },
};

const ITEM_CLASS =
  'flex flex-col overflow-hidden rounded-lg border bg-card text-card-foreground data-[dragging]:shadow-lg data-[grabbed]:ring-2 data-[grabbed]:ring-ring data-[resizing]:shadow-lg';

function Handle() {
  return (
    <GridLayoutHandle render={<Button type="button" variant="ghost" size="icon-sm" />}>
      <GripVertical className="size-4 text-muted-foreground" aria-hidden />
    </GridLayoutHandle>
  );
}

function Tile({ title, actions, children }: { title: string; actions?: ReactNode; children?: ReactNode }) {
  return (
    <>
      <div className="flex items-center gap-1 p-1 pe-2">
        <Handle />
        <h3 className="min-w-0 flex-1 truncate text-sm font-medium">{title}</h3>
        {actions}
      </div>
      <div className="min-h-0 flex-1 overflow-auto px-3 pb-3 text-sm text-muted-foreground">{children}</div>
    </>
  );
}

const WIDGETS: Record<string, { title: string; body: ReactNode; w: number; h: number }> = {
  visits: { title: 'Library visits', body: <Bars values={[12, 18, 9, 22, 27, 16, 24]} />, w: 6, h: 2 },
  loans: { title: 'Loans today', body: <Figure value="184" note="12 more than yesterday" />, w: 3, h: 2 },
  returns: { title: 'Returns due', body: <Figure value="31" note="4 are late" />, w: 3, h: 2 },
  events: { title: 'Events', body: 'Story hour at 10:00, map workshop at 14:30.', w: 4, h: 2 },
  shelves: { title: 'Shelves to check', body: 'Travel, poetry and local history.', w: 4, h: 2 },
  notes: { title: 'Notes', body: 'The reading room opens an hour later on Friday.', w: 4, h: 2 },
};

function Figure({ value, note }: { value: string; note: string }) {
  return (
    <>
      <p className="text-3xl font-semibold tabular-nums text-foreground">{value}</p>
      <p>{note}</p>
    </>
  );
}

function Bars({ values }: { values: number[] }) {
  return (
    <div className="flex h-full items-end gap-2" aria-hidden>
      {values.map((value, index) => (
        <div key={index} className="flex-1 rounded-sm bg-primary/70" style={{ height: `${(value / 27) * 100}%` }} />
      ))}
    </div>
  );
}

const DASHBOARD: GridLayoutValues<'wide' | 'narrow'> = {
  wide: [
    { i: 'visits', x: 0, y: 0, w: 6, h: 2, minW: 3, minH: 2 },
    { i: 'loans', x: 6, y: 0, w: 3, h: 2, minW: 2 },
    { i: 'returns', x: 9, y: 0, w: 3, h: 2, minW: 2 },
    { i: 'events', x: 0, y: 2, w: 4, h: 2 },
    { i: 'shelves', x: 4, y: 2, w: 8, h: 2 },
  ],
  narrow: [
    { i: 'visits', x: 0, y: 0, w: 4, h: 2, minW: 2, minH: 2 },
    { i: 'loans', x: 0, y: 2, w: 2, h: 2 },
    { i: 'returns', x: 2, y: 2, w: 2, h: 2 },
    { i: 'events', x: 0, y: 4, w: 4, h: 2 },
    { i: 'shelves', x: 0, y: 6, w: 4, h: 2 },
  ],
};
const DASHBOARD_BREAKPOINTS = { wide: 640, narrow: 0 };
const DASHBOARD_COLS = { wide: 12, narrow: 4 };

function Dashboard() {
  const { locale } = usePreviewEnv();
  const [layouts, setLayouts] = useState(DASHBOARD);
  const [editing, setEditing] = useState(true);
  const missing = Object.keys(WIDGETS).filter((id) => !layouts.wide?.some((item) => item.i === id));
  const add = (i: string) =>
    setLayouts(
      mapLayouts(layouts, (layout, name) =>
        addItem(
          layout,
          { i, w: WIDGETS[i].w, h: WIDGETS[i].h },
          { cols: DASHBOARD_COLS[name], compactor: verticalCompactor },
        ),
      ),
    );
  const remove = (i: string) =>
    setLayouts(
      mapLayouts(layouts, (layout, name) =>
        removeItem(layout, i, { cols: DASHBOARD_COLS[name], compactor: verticalCompactor }),
      ),
    );
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <label className="me-auto flex items-center gap-2 text-sm">
          <Switch checked={editing} onCheckedChange={setEditing} />
          Edit
        </label>
        {missing.map((id) => (
          <Button key={id} variant="outline" size="sm" onClick={() => add(id)}>
            <Plus aria-hidden />
            {WIDGETS[id].title}
          </Button>
        ))}
      </div>
      <ResponsiveGridLayout
        aria-label="Library overview"
        breakpoints={DASHBOARD_BREAKPOINTS}
        cols={DASHBOARD_COLS}
        value={layouts}
        onValueChange={setLayouts}
        disabled={!editing}
        rowHeight={72}
        gap={12}
        labels={LABELS[locale]}
      >
        {({ layout }) =>
          readingOrder(layout).map((id) => (
            <GridLayoutItem key={id} value={id} label={WIDGETS[id].title} className={ITEM_CLASS}>
              <Tile
                title={WIDGETS[id].title}
                actions={
                  editing ? (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remove ${WIDGETS[id].title}`}
                      onClick={() => remove(id)}
                    >
                      <X aria-hidden />
                    </Button>
                  ) : null
                }
              >
                {WIDGETS[id].body}
              </Tile>
            </GridLayoutItem>
          ))
        }
      </ResponsiveGridLayout>
    </div>
  );
}

const WIDTHS = { Large: '100%', Medium: 520, Small: 320 };
const SIZES = { large: 560, medium: 400, small: 0 };
const SIZE_COLS = { large: 6, medium: 4, small: 2 };

function Breakpoints() {
  const [width, setWidth] = useState<keyof typeof WIDTHS>('Large');
  const [layouts, setLayouts] = useState<GridLayoutValues<keyof typeof SIZES>>({ large: BOXES });
  return (
    <div className="max-w-2xl space-y-3">
      <ToggleGroup
        aria-label="Width"
        variant="outline"
        size="sm"
        value={width}
        onValueChange={(value) => {
          if (value in WIDTHS) setWidth(value as keyof typeof WIDTHS);
        }}
      >
        {Object.keys(WIDTHS).map((name) => (
          <ToggleGroupItem key={name} value={name}>
            {name}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <div style={{ width: WIDTHS[width], maxWidth: '100%' }}>
        <ResponsiveGridLayout
          aria-label="Boxes at each width"
          breakpoints={SIZES}
          cols={SIZE_COLS}
          rowHeight={56}
          value={layouts}
          onValueChange={setLayouts}
          className="rounded-lg bg-muted/40 p-2"
        >
          {({ layout }) =>
            readingOrder(layout).map((id) => (
              <GridLayoutItem key={id} value={id} label={`Box ${id}`} className={ITEM_CLASS}>
                <Tile title={id} />
              </GridLayoutItem>
            ))
          }
        </ResponsiveGridLayout>
      </div>
      <p className="text-sm text-muted-foreground">Arranged by hand: {Object.keys(layouts).join(', ')}</p>
    </div>
  );
}

const COMPACTORS = {
  Vertical: verticalCompactor,
  Horizontal: horizontalCompactor,
  Wrap: wrapCompactor,
  Free: freeCompactor,
  Overlap: overlapCompactor,
};
const BOXES: GridLayoutValue = [
  { i: 'A', x: 0, y: 0, w: 2, h: 1 },
  { i: 'B', x: 2, y: 0, w: 2, h: 1 },
  { i: 'C', x: 4, y: 0, w: 2, h: 1 },
  { i: 'D', x: 0, y: 1, w: 3, h: 1 },
  { i: 'E', x: 3, y: 1, w: 2, h: 1 },
];

function ClosingUp() {
  const [kind, setKind] = useState<keyof typeof COMPACTORS>('Vertical');
  const [layout, setLayout] = useState(BOXES);
  return (
    <div className="max-w-2xl space-y-3">
      <ToggleGroup
        aria-label="Compactor"
        variant="outline"
        size="sm"
        className="flex-wrap"
        value={kind}
        onValueChange={(value) => {
          if (value in COMPACTORS) setKind(value as keyof typeof COMPACTORS);
        }}
      >
        {Object.keys(COMPACTORS).map((name) => (
          <ToggleGroupItem key={name} value={name}>
            {name}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <GridLayout
        aria-label="Boxes"
        cols={6}
        rowHeight={56}
        value={layout}
        onValueChange={setLayout}
        compactor={COMPACTORS[kind]}
        className="min-h-80 content-start rounded-lg bg-muted/40 p-2"
      >
        {readingOrder(layout).map((id) => (
          <GridLayoutItem key={id} value={id} label={`Box ${id}`} className={ITEM_CLASS}>
            <Tile title={id} />
          </GridLayoutItem>
        ))}
      </GridLayout>
    </div>
  );
}

const LIMITED: GridLayoutValue = [
  { i: 'pinned', x: 0, y: 0, w: 6, h: 1, static: true },
  { i: 'sized', x: 0, y: 1, w: 2, h: 2, minW: 2, maxW: 4, maxH: 3 },
  { i: 'moves', x: 2, y: 1, w: 2, h: 2, isResizable: false },
  { i: 'edges', x: 4, y: 1, w: 2, h: 2, resizeHandles: ['s', 'e', 'w', 'se'] },
  { i: 'wide', x: 0, y: 3, w: 4, h: 2 },
];
const LIMIT_TITLES: Record<string, string> = {
  pinned: 'Static',
  sized: '2 to 4 wide, up to 3 high',
  moves: 'Moves only',
  edges: 'Resizes from its sides',
  wide: 'Keeps 16:9',
};
const WIDE = [aspectRatio(16 / 9)];

function Limits() {
  return (
    <GridLayout aria-label="Items with limits" cols={6} rowHeight={64} defaultValue={LIMITED} className="max-w-2xl">
      {LIMITED.map(({ i }) => (
        <GridLayoutItem key={i} value={i} label={LIMIT_TITLES[i]} constraints={i === 'wide' ? WIDE : undefined} className={ITEM_CLASS}>
          <Tile title={LIMIT_TITLES[i]} />
        </GridLayoutItem>
      ))}
    </GridLayout>
  );
}

const PICTURES: GridLayoutValue = [
  { i: 'Harbour', x: 0, y: 0, w: 2, h: 2 },
  { i: 'Orchard', x: 2, y: 0, w: 2, h: 2 },
  { i: 'Bridge', x: 4, y: 0, w: 2, h: 2 },
];
const SQUARE = [aspectRatio(1)];

function WholeItem() {
  return (
    <GridLayout
      aria-label="Pictures"
      cols={8}
      rowHeight={64}
      defaultValue={PICTURES}
      constraints={SQUARE}
      dragFrom="item"
      className="max-w-2xl"
      placeholder={<GridLayoutPlaceholder className="rounded-lg border-solid bg-primary/20" />}
    >
      {PICTURES.map(({ i }) => (
        <GridLayoutItem
          key={i}
          value={i}
          label={i}
          className={ITEM_CLASS}
          renderResizer={(axis) => <GridLayoutResizer axis={axis} className="rounded-full bg-primary/60 after:hidden" />}
        >
          <Tile title={i} />
        </GridLayoutItem>
      ))}
    </GridLayout>
  );
}

export default defineDemo({
  entry: '@publikit/gridlayout',
  title: 'Grid layout',
  description:
    'A grid of items people move and resize by dragging or with the keyboard: Space or Enter picks an item up, the arrows move it, Space or Enter drops it and Escape puts it back. The layout is plain data the host saves.',
  covers: ['GridLayout', 'ResponsiveGridLayout', 'GridLayoutItem', 'GridLayoutHandle', 'GridLayoutResizer', 'GridLayoutPlaceholder'],
  stories: [
    {
      name: 'Dashboard',
      description:
        'Widgets to move, resize, add and remove, with one layout for a wide grid and one for a phone. Edit turns moving off. Screen reader text follows the toolbar locale.',
      render: Dashboard,
    },
    {
      name: 'Breakpoints',
      description:
        'Only the large layout is saved. The others are made from it until you move something there, and then that width keeps its own.',
      render: Breakpoints,
    },
    {
      name: 'Closing up',
      description: 'The five compactors, each a different answer to what the other items do after a move.',
      render: ClosingUp,
    },
    {
      name: 'Limits',
      description: 'A static item, sizes with limits, an item that only moves, one that resizes from its sides and one with a constraint of its own.',
      render: Limits,
    },
    {
      name: 'Drag from anywhere',
      description: '`dragFrom="item"` for a mouse or a pen, `aspectRatio(1)` for square items, and a resizer and a placeholder of your own.',
      render: WholeItem,
    },
  ],
});
