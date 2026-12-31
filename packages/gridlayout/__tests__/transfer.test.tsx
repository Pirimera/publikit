import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test';
import { useState } from 'react';
import { renderToString } from 'react-dom/server';
import { act, createEvent, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { settle } from '@ui-sdk/core/testing';
import {
  freeCompactor,
  GridLayout,
  GridLayoutBackground,
  GridLayoutGroup,
  GridLayoutHandle,
  GridLayoutItem,
  GridLayoutSource,
  ResponsiveGridLayout,
  readingOrder,
  verticalCompactor,
  type GridLayoutProps,
  type GridLayoutTransfer,
  type GridLayoutValue,
  type GridLayoutValues,
} from '../src';
import { placeItem } from '../src/core/change';

// Each column and row is 100 pixels with its gap. The left grid has 4 columns
// from 0, the right one 2 from 500.
const GRIDS: Record<string, { left: number; cols: number }> = {
  Left: { left: 0, cols: 4 },
  Right: { left: 500, cols: 2 },
};
const HEIGHT = 600;
const LEFT: GridLayoutValue = [
  { i: 'sales', x: 0, y: 0, w: 2, h: 1 },
  { i: 'costs', x: 2, y: 0, w: 2, h: 1 },
  { i: 'notes', x: 0, y: 1, w: 2, h: 1 },
];
const RIGHT: GridLayoutValue = [{ i: 'tasks', x: 0, y: 0, w: 2, h: 1 }];

const spanOf = (value: string) => {
  const [start, size] = value.split(' / span ').map(Number);
  return { start: start - 1, size };
};
function rectOf(el: HTMLElement): DOMRect {
  const list = el.closest<HTMLElement>('[role="list"]');
  const grid = list && GRIDS[list.getAttribute('aria-label') ?? ''];
  if (!grid) return new DOMRect(0, 800, 100, 100);
  const cell = el.closest<HTMLElement>('[style*="grid-column"]');
  if (el === list || !cell) return new DOMRect(grid.left, 0, grid.cols * 100 - 10, HEIGHT);
  const column = spanOf(cell.style.gridColumn);
  const row = spanOf(cell.style.gridRow);
  return new DOMRect(grid.left + column.start * 100, row.start * 100, column.size * 100 - 10, row.size * 100 - 10);
}

const original = {
  rect: HTMLElement.prototype.getBoundingClientRect,
  width: Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth'),
  client: Object.getOwnPropertyDescriptor(Element.prototype, 'clientWidth'),
  at: document.elementFromPoint,
};
beforeEach(() => {
  HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
    return rectOf(this);
  };
  const width = {
    configurable: true,
    get(this: HTMLElement) {
      return rectOf(this).width;
    },
  };
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', width);
  Object.defineProperty(Element.prototype, 'clientWidth', width);
  document.elementFromPoint = (x, y) =>
    screen.queryAllByRole('list').find((el) => {
      const rect = rectOf(el);
      return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
    }) ?? document.body;
});
afterEach(() => {
  HTMLElement.prototype.getBoundingClientRect = original.rect;
  if (original.width) Object.defineProperty(HTMLElement.prototype, 'offsetWidth', original.width);
  if (original.client) Object.defineProperty(Element.prototype, 'clientWidth', original.client);
  document.elementFromPoint = original.at;
});

const places = (layout?: GridLayoutValue | null) =>
  layout?.map(({ i, x, y, w, h }) => `${i}:${x},${y},${w},${h}`).join(' ');
const items = (layout: GridLayoutValue) =>
  readingOrder(layout).map((i) => (
    <GridLayoutItem key={i} value={i} label={i} data-testid={i}>
      <GridLayoutHandle />
    </GridLayoutItem>
  ));

type Setup = {
  left?: Partial<GridLayoutProps>;
  right?: Partial<GridLayoutProps>;
  onTransfer?: (transfer: GridLayoutTransfer) => void;
  start?: GridLayoutValue;
};
function setup({ left: leftProps, right: rightProps, onTransfer, start = LEFT }: Setup = {}) {
  const now: { left: GridLayoutValue; right: GridLayoutValue } = { left: start, right: RIGHT };
  const reasons: string[] = [];
  function Host() {
    const [left, setLeft] = useState(start);
    const [right, setRight] = useState(RIGHT);
    now.left = left;
    now.right = right;
    const grid = { rowHeight: 90, gap: 10 };
    return (
      <GridLayoutGroup onTransfer={onTransfer}>
        <GridLayoutSource item={{ i: 'chart', w: 1, h: 1 }} label="Chart">
          Chart
        </GridLayoutSource>
        <GridLayout
          {...grid}
          aria-label="Left"
          name="left"
          cols={4}
          value={left}
          onValueChange={(value, { reason, item }) => {
            reasons.push(`left ${reason} ${item}`);
            setLeft(value);
          }}
          {...leftProps}
        >
          {items(left)}
        </GridLayout>
        <GridLayout
          {...grid}
          aria-label="Right"
          name="right"
          cols={2}
          value={right}
          onValueChange={(value, { reason, item }) => {
            reasons.push(`right ${reason} ${item}`);
            setRight(value);
          }}
          {...rightProps}
        >
          {items(right)}
        </GridLayout>
      </GridLayoutGroup>
    );
  }
  return { ...render(<Host />), now, reasons };
}

// Not the copy that follows the pointer.
const item = (name: string) => screen.getAllByTestId(name).filter((el) => !el.closest('[data-drag-preview]'))[0];
const handle = (name: string) => screen.getByRole('button', { name: `Move ${name}` });
const source = () => screen.getByRole('button', { name: 'Chart' });
const placeholder = (grid: string) =>
  screen.getByRole('list', { name: grid }).querySelector<HTMLElement>(':scope > [data-slot="grid-layout-placeholder"]');
const cellOf = (el: HTMLElement | null) => el && `${el.style.gridColumn} | ${el.style.gridRow}`;
const copy = () => document.querySelector<HTMLElement>('[data-drag-preview]');
const heard = (text: string) =>
  waitFor(() => expect(document.querySelector('[aria-live="assertive"]')?.textContent).toBe(text));
const rest = () =>
  act(async () => {
    await settle();
  });

const at = (x: number, y: number) => ({
  clientX: x,
  clientY: y,
  button: 0,
  pointerId: 1,
  isPrimary: true,
  bubbles: true,
});
let pointer = { x: 0, y: 0 };
async function hold(el: Element, from: { x: number; y: number }, to: { x: number; y: number }) {
  act(() => void fireEvent.pointerDown(el, { ...at(from.x, from.y), buttons: 1 }));
  act(() => void fireEvent.pointerMove(el, { ...at(from.x + 5, from.y + 5), buttons: 1 }));
  await moveTo(el, to);
}
async function moveTo(el: Element, to: { x: number; y: number }) {
  pointer = to;
  act(() => void fireEvent.pointerMove(el, { ...at(to.x, to.y), buttons: 1 }));
  await rest();
}
async function letGo(el: Element) {
  act(() => void fireEvent.pointerUp(el, at(pointer.x, pointer.y)));
  await rest();
}
async function press(el: Element, ...keys: string[]) {
  for (const key of keys) {
    act(() => {
      fireEvent.keyDown(el, { key });
      fireEvent.keyUp(el, { key });
    });
  }
  await rest();
}

describe('dragging to another grid', () => {
  it('makes room there, closes up here and reports each grid once', async () => {
    const onTransfer = mock();
    const { now, reasons } = setup({ onTransfer });
    const grip = handle('sales');
    await hold(grip, { x: 20, y: 20 }, { x: 520, y: 20 });
    expect(cellOf(placeholder('Right'))).toBe('1 / span 2 | 1 / span 1');
    expect(cellOf(item('tasks'))).toBe('1 / span 2 | 2 / span 1');
    expect(placeholder('Left')).toBeNull();
    expect(item('sales')).toHaveAttribute('data-away');
    expect(cellOf(item('notes'))).toBe('1 / span 2 | 1 / span 1');
    expect(handle('sales')).toBeEnabled();
    expect(copy()).not.toBeNull();
    expect(reasons).toEqual([]);

    await letGo(grip);
    expect(places(now.left)).toBe('costs:2,0,2,1 notes:0,0,2,1');
    expect(places(now.right)).toBe('tasks:0,1,2,1 sales:0,0,2,1');
    expect(reasons).toEqual(['right transfer sales', 'left transfer sales']);
    expect(copy()).toBeNull();
    expect(placeholder('Right')).toBeNull();
    expect(onTransfer).toHaveBeenCalledTimes(1);
    const [transfer] = onTransfer.mock.calls[0] as [GridLayoutTransfer];
    expect(transfer).toMatchObject({ from: 'left', to: 'right', item: { i: 'sales', x: 0, y: 0, w: 2, h: 1 } });
    expect(places(transfer.fromLayout)).toBe(places(now.left));
    expect(places(transfer.toLayout)).toBe(places(now.right));
  });

  it('fits a wide item and lets it go below the others', async () => {
    const { now } = setup({ start: LEFT.map((entry) => (entry.i === 'notes' ? { ...entry, w: 4 } : entry)) });
    await hold(handle('notes'), { x: 20, y: 120 }, { x: 520, y: 220 });
    await letGo(handle('notes'));
    expect(places(now.right)).toBe('tasks:0,0,2,1 notes:0,1,2,1');
  });

  it('comes home when the pointer goes back, and when it is let go outside or with Escape', async () => {
    const { now, reasons } = setup();
    const grip = handle('sales');
    await hold(grip, { x: 20, y: 20 }, { x: 520, y: 20 });
    await moveTo(grip, { x: 20, y: 20 });
    expect(item('sales')).not.toHaveAttribute('data-away');
    expect(placeholder('Right')).toBeNull();
    expect(cellOf(item('tasks'))).toBe('1 / span 2 | 1 / span 1');
    expect(cellOf(item('notes'))).toBe('1 / span 2 | 2 / span 1');
    await moveTo(grip, { x: 520, y: 20 });
    act(() => void fireEvent.keyDown(document.body, { key: 'Escape' }));
    await rest();
    expect(placeholder('Right')).toBeNull();
    expect(copy()).toBeNull();
    expect(cellOf(item('sales'))).toBe('1 / span 2 | 1 / span 1');
    expect(reasons).toEqual([]);
    expect(places(now.right)).toBe(places(RIGHT));
  });

  it('still moves items inside their own grid', async () => {
    const { reasons, now } = setup();
    await hold(handle('sales'), { x: 20, y: 20 }, { x: 20, y: 120 });
    expect(copy()).not.toBeNull();
    expect(cellOf(placeholder('Left'))).toBe('1 / span 2 | 2 / span 1');
    await letGo(handle('sales'));
    expect(reasons).toEqual(['left drag sales']);
    expect(places(now.left)).toBe('sales:0,1,2,1 costs:2,0,2,1 notes:0,0,2,1');
  });

  it('stays out of a grid that refuses it, is disabled, has its key, or has no room', async () => {
    const canAccept = mock(() => false);
    const cases: [string, Setup][] = [
      ['refuses', { right: { canAccept } }],
      ['disabled', { right: { disabled: true } }],
      ['same key', { right: { value: [{ i: 'sales', x: 0, y: 0, w: 1, h: 1 }], children: null } }],
      ['no rows left', { right: { maxRows: 1 } }],
      ['collision', { right: { compactor: { ...freeCompactor, preventCollision: true } } }],
      ['no name', { right: { name: undefined } }],
      ['bounded', { start: LEFT.map((entry) => ({ ...entry, isBounded: true })) }],
    ];
    for (const [why, options] of cases) {
      const { reasons, unmount } = setup(options);
      const grip = screen.getAllByRole('button', { name: 'Move sales' })[0];
      await hold(grip, { x: 20, y: 20 }, { x: 520, y: 20 });
      expect(placeholder('Right'), why).toBeNull();
      await letGo(grip);
      expect(
        reasons.filter((reason) => reason.includes('transfer')),
        why,
      ).toEqual([]);
      unmount();
    }
    expect(canAccept.mock.calls[0] as unknown[]).toMatchObject([{ i: 'sales' }, 'left']);
  });

  it('changes neither grid when the host cancels, in the group or in the grid it reached', async () => {
    const first = setup({ onTransfer: (transfer) => transfer.cancel() });
    await hold(handle('sales'), { x: 20, y: 20 }, { x: 520, y: 20 });
    await letGo(handle('sales'));
    expect(first.reasons).toEqual([]);
    expect(cellOf(item('sales'))).toBe('1 / span 2 | 1 / span 1');
    first.unmount();
    const second = setup({ right: { onValueChange: (_value, details) => details.cancel() } });
    await hold(handle('sales'), { x: 20, y: 20 }, { x: 520, y: 20 });
    await letGo(handle('sales'));
    expect(second.reasons).toEqual([]);
    expect(places(second.now.left)).toBe(places(LEFT));
    expect(item('sales')).not.toHaveAttribute('data-away');
  });

  it('tells a disabled grid nothing, and a constraint the size the item gets', async () => {
    const onDraftChange = mock();
    const widths: number[] = [];
    const wide = LEFT.map((entry) => (entry.i === 'notes' ? { ...entry, w: 4 } : entry));
    const first = setup({ right: { disabled: true, onDraftChange } });
    await hold(handle('sales'), { x: 20, y: 20 }, { x: 520, y: 20 });
    await letGo(handle('sales'));
    expect(onDraftChange).not.toHaveBeenCalled();
    first.unmount();
    const watch = {
      name: 'watch',
      position: ({ w }: { w: number }, to: { x: number; y: number }) => {
        widths.push(w);
        return to;
      },
    };
    setup({ start: wide, right: { constraints: [watch] } });
    await hold(handle('notes'), { x: 20, y: 120 }, { x: 520, y: 220 });
    expect([...new Set(widths)]).toEqual([2]);
    await letGo(handle('notes'));
  });

  it('leaves nothing behind when a grid goes away under the drag', async () => {
    const { unmount } = setup();
    await hold(handle('sales'), { x: 20, y: 20 }, { x: 520, y: 20 });
    unmount();
    await rest();
    expect(copy()).toBeNull();
  });
});

describe('the keyboard', () => {
  it('takes an item to the next grid, moves it there, drops it and follows with the focus', async () => {
    const { now, reasons } = setup();
    handle('sales').focus();
    await press(handle('sales'), ' ', 'PageDown');
    expect(cellOf(placeholder('Right'))).toBe('1 / span 2 | 1 / span 1');
    await heard('sales is in Right, column 1, row 1.');
    await press(handle('sales'), 'ArrowDown');
    expect(cellOf(placeholder('Right'))).toBe('1 / span 2 | 2 / span 1');
    await heard('sales, column 1, row 2.');
    expect(handle('sales')).toHaveFocus();
    expect(reasons).toEqual([]);
    await press(handle('sales'), 'Enter');
    expect(places(now.right)).toBe('tasks:0,0,2,1 sales:0,1,2,1');
    expect(reasons).toEqual(['right transfer sales', 'left transfer sales']);
    await waitFor(() => expect(handle('sales')).toHaveFocus());
    expect(screen.getByRole('list', { name: 'Right' })).toContainElement(handle('sales'));
    await heard('Dropped sales at column 1, row 2.');
  });

  it('goes round the grids and back, and Escape brings the item home', async () => {
    const { reasons } = setup();
    handle('sales').focus();
    await press(handle('sales'), ' ', 'PageUp');
    expect(placeholder('Right')).not.toBeNull();
    await press(handle('sales'), 'PageUp');
    expect(placeholder('Right')).toBeNull();
    expect(item('sales')).not.toHaveAttribute('data-away');
    await heard('sales is in Left, column 1, row 1.');
    await press(handle('sales'), 'PageDown', 'Escape');
    expect(placeholder('Right')).toBeNull();
    await heard('sales is back at column 1, row 1.');
    await press(handle('sales'), ' ', 'PageDown');
    act(() => handle('costs').focus());
    expect(placeholder('Right')).toBeNull();
    expect(cellOf(item('sales'))).toBe('1 / span 2 | 1 / span 1');
    expect(reasons).toEqual([]);
  });

  it('says when no other grid takes the item, and explains the keys only where there is one', async () => {
    const { unmount } = setup({ right: { canAccept: () => false } });
    expect(handle('sales')).toHaveAccessibleDescription(/Page Up and Page Down/);
    handle('sales').focus();
    await press(handle('sales'), ' ', 'PageDown');
    await heard('sales can’t go further.');
    unmount();
    render(
      <GridLayout defaultValue={LEFT} name="alone">
        {items(LEFT)}
      </GridLayout>,
    );
    expect(handle('sales')).not.toHaveAccessibleDescription(/Page Up/);
  });
});

describe('a source', () => {
  it('puts a new item where it is dropped', async () => {
    const onTransfer = mock();
    const { now, reasons } = setup({ onTransfer });
    await hold(source(), { x: 50, y: 850 }, { x: 350, y: 150 });
    expect(source()).toHaveAttribute('data-dragging');
    expect(cellOf(placeholder('Left'))).toBe('4 / span 1 | 2 / span 1');
    await moveTo(source(), { x: 550, y: 50 });
    expect(placeholder('Left')).toBeNull();
    expect(placeholder('Right')).not.toBeNull();
    await letGo(source());
    expect(places(now.right)).toBe('tasks:0,1,2,1 chart:0,0,1,1');
    expect(reasons).toEqual(['right transfer chart']);
    expect(onTransfer.mock.calls[0][0]).toMatchObject({ from: null, fromLayout: null, to: 'right' });
    expect(source()).not.toHaveAttribute('data-dragging');
  });

  it('drops nothing on Escape', async () => {
    const { reasons } = setup();
    await hold(source(), { x: 50, y: 850 }, { x: 350, y: 150 });
    act(() => void fireEvent.keyDown(document.body, { key: 'Escape' }));
    await rest();
    expect(placeholder('Left')).toBeNull();
    expect(copy()).toBeNull();
    expect(reasons).toEqual([]);
  });

  it('works from the keyboard and keeps the focus', async () => {
    const { now } = setup();
    source().focus();
    await press(source(), 'Enter');
    await heard('Chart is in Left, column 1, row 1.');
    expect(source()).toHaveAttribute('aria-pressed', 'true');
    await press(source(), 'PageDown', 'ArrowRight', ' ');
    expect(places(now.right)).toContain('chart:1,0,1,1');
    expect(source()).toHaveFocus();
    // Its key is taken in that grid now, so it goes to the other one, or nowhere.
    await press(source(), 'Enter', 'Escape');
    await heard('Chart was put back.');
    expect(placeholder('Left')).toBeNull();
    expect(source()).toHaveAttribute('aria-pressed', 'false');
  });

  it('makes a new item each time when it gets a function', async () => {
    const reached: string[] = [];
    let count = 0;
    render(
      <GridLayoutGroup onTransfer={({ item: { i } }) => reached.push(i)}>
        <GridLayoutSource item={() => ({ i: `chart-${++count}`, w: 1, h: 1 })} label="Chart">
          Chart
        </GridLayoutSource>
        <GridLayout aria-label="Left" name="left" cols={4} />
      </GridLayoutGroup>,
    );
    source().focus();
    await press(source(), ' ', ' ');
    await press(source(), ' ', ' ');
    expect(reached).toEqual(['chart-1', 'chart-2']);
  });
});

describe('a responsive grid', () => {
  it('adds and removes a transferred item in every saved layout', async () => {
    const cols = { wide: 4, narrow: 2 };
    let now: GridLayoutValues<'wide' | 'narrow'> = {};
    function Host() {
      const [layouts, setLayouts] = useState<typeof now>({
        wide: LEFT,
        narrow: [
          { i: 'notes', x: 0, y: 0, w: 2, h: 1 },
          { i: 'sales', x: 0, y: 1, w: 2, h: 1 },
        ],
      });
      const [right, setRight] = useState(RIGHT);
      now = layouts;
      return (
        <GridLayoutGroup>
          <ResponsiveGridLayout
            aria-label="Left"
            name="left"
            breakpoints={{ wide: 100, narrow: 0 }}
            cols={cols}
            value={layouts}
            onValueChange={setLayouts}
          >
            {({ layout }) => items(layout)}
          </ResponsiveGridLayout>
          <GridLayout aria-label="Right" name="right" cols={2} value={right} onValueChange={setRight}>
            {items(right)}
          </GridLayout>
        </GridLayoutGroup>
      );
    }
    render(<Host />);
    handle('sales').focus();
    await press(handle('sales'), ' ', 'PageDown', ' ');
    expect(places(now.wide)).toBe('costs:2,0,2,1 notes:0,0,2,1');
    expect(places(now.narrow)).toBe('notes:0,0,2,1');
    handle('tasks').focus();
    await press(handle('tasks'), ' ', 'PageUp', ' ');
    expect(places(now.wide)).toContain('tasks:');
    expect(places(now.narrow)).toBe('notes:0,0,2,1 tasks:0,1,2,1');
  });
});

describe('what the browser drags', () => {
  function drag(type: 'dragEnter' | 'dragOver' | 'dragLeave' | 'drop', x: number, y: number, init = {}) {
    const list = screen.getByRole('list', { name: 'Left' });
    const event = createEvent[type](list, { dataTransfer: { types: ['text/plain'], getData: () => 'hello' }, ...init });
    Object.defineProperties(event, { clientX: { value: x }, clientY: { value: y } });
    act(() => void fireEvent(list, event));
    return event;
  }

  it('comes in as the item the host makes of it', async () => {
    let made = 0;
    const text: string[] = [];
    const { now, reasons } = setup({ left: { dropItem: () => ({ i: `note-${++made}`, w: 1, h: 1 }) } });
    expect(drag('dragEnter', 350, 150).defaultPrevented).toBe(true);
    drag('dragOver', 350, 150);
    await rest();
    expect(cellOf(placeholder('Left'))).toBe('4 / span 1 | 2 / span 1');
    drag('dragLeave', 450, 150);
    await rest();
    expect(placeholder('Left')).toBeNull();
    drag('dragOver', 350, 150);
    const drop = drag('drop', 350, 150);
    text.push(drop.type);
    await rest();
    expect(drop.defaultPrevented).toBe(true);
    expect(places(now.left)).toContain('note-2:3,1,1,1');
    expect(reasons).toEqual(['left drop note-2']);
  });

  it('is left to the page when the host refuses it, asks for nothing, or the grid is disabled', () => {
    for (const left of [{ dropItem: () => null }, {}, { disabled: true, dropItem: () => ({ i: 'x', w: 1, h: 1 }) }]) {
      const { unmount } = setup({ left });
      expect(drag('dragOver', 350, 150).defaultPrevented).toBe(false);
      expect(placeholder('Left')).toBeNull();
      expect(drag('drop', 350, 150).defaultPrevented).toBe(false);
      unmount();
    }
  });

  it('reads the data from the event of the change', async () => {
    let data = '';
    setup({
      left: {
        dropItem: () => ({ i: 'note', w: 1, h: 1 }),
        onValueChange: (_value, details) => {
          if (details.reason === 'drop') data = details.event?.dataTransfer?.getData('text/plain') ?? '';
        },
      },
    });
    drag('dragOver', 350, 150);
    drag('drop', 350, 150);
    await rest();
    expect(data).toBe('hello');
  });
});

describe('grids that change on the way', () => {
  function Pair({ leftGrid = true, rightGrid = true, disabled = false }) {
    const [left, setLeft] = useState(LEFT);
    const [right, setRight] = useState(RIGHT);
    return (
      <GridLayoutGroup>
        {leftGrid && (
          <GridLayout aria-label="Left" name="left" cols={4} value={left} onValueChange={setLeft} rowHeight={90}>
            {items(left)}
          </GridLayout>
        )}
        {rightGrid && (
          <GridLayout
            aria-label="Right"
            name="right"
            cols={2}
            value={right}
            onValueChange={setRight}
            rowHeight={90}
            disabled={disabled}
          >
            {items(right)}
          </GridLayout>
        )}
      </GridLayoutGroup>
    );
  }

  it('puts the item back when the grid it is in goes away or gets disabled', async () => {
    for (const change of [{ rightGrid: false }, { disabled: true }]) {
      const { rerender, unmount } = render(<Pair />);
      const grip = handle('sales');
      await hold(grip, { x: 20, y: 20 }, { x: 520, y: 20 });
      expect(item('sales')).toHaveAttribute('data-away');
      rerender(<Pair {...change} />);
      await rest();
      await letGo(grip);
      expect(item('sales')).not.toHaveAttribute('data-away');
      expect(cellOf(item('sales'))).toBe('1 / span 2 | 1 / span 1');
      expect(copy()).toBeNull();
      unmount();

      const again = render(<Pair />);
      handle('sales').focus();
      await press(handle('sales'), ' ', 'PageDown');
      again.rerender(<Pair {...change} />);
      await rest();
      await press(handle('sales'), 'ArrowDown');
      expect(item('sales')).not.toHaveAttribute('data-away');
      expect(handle('sales')).toHaveAttribute('aria-pressed', 'true');
      again.unmount();
    }
  });

  it('takes the item along when its own grid goes away', async () => {
    const { rerender } = render(<Pair />);
    handle('sales').focus();
    await press(handle('sales'), ' ', 'PageDown');
    expect(placeholder('Right')).not.toBeNull();
    rerender(<Pair leftGrid={false} />);
    await rest();
    expect(placeholder('Right')).toBeNull();
    expect(cellOf(item('tasks'))).toBe('1 / span 2 | 1 / span 1');
  });

  it('counts columns from the right in a page that reads from there', async () => {
    render(
      <div dir="rtl">
        <GridLayoutGroup>
          <GridLayoutSource item={{ i: 'chart', w: 1, h: 1 }} label="Chart">
            Chart
          </GridLayoutSource>
          <GridLayout aria-label="Left" name="only" cols={4} rowHeight={90} gap={10} />
        </GridLayoutGroup>
      </div>,
    );
    source().focus();
    await press(source(), ' ', 'ArrowLeft');
    const shown = document.querySelector<HTMLElement>('[data-slot="grid-layout-placeholder"]');
    expect(cellOf(shown)).toBe('2 / span 1 | 1 / span 1');
    await press(source(), 'Escape');
    await hold(source(), { x: 50, y: 850 }, { x: 350, y: 50 });
    expect(cellOf(placeholder('Left'))).toBe('1 / span 1 | 1 / span 1');
    await moveTo(source(), { x: 50, y: 50 });
    expect(cellOf(placeholder('Left'))).toBe('4 / span 1 | 1 / span 1');
  });

  it('gives an item to the innermost grid, and never to one inside itself', async () => {
    const inner = mock();
    function Nested() {
      return (
        <GridLayoutGroup>
          <GridLayoutSource item={{ i: 'chart', w: 1, h: 1 }} label="Chart">
            Chart
          </GridLayoutSource>
          <GridLayout aria-label="Left" name="outer" cols={4} defaultValue={[{ i: 'box', x: 0, y: 0, w: 2, h: 2 }]}>
            <GridLayoutItem value="box" label="box" data-testid="box">
              <GridLayoutHandle />
              <GridLayout aria-label="Right" name="inner" cols={2} onValueChange={inner} />
            </GridLayoutItem>
          </GridLayout>
        </GridLayoutGroup>
      );
    }
    render(<Nested />);
    await hold(source(), { x: 50, y: 850 }, { x: 520, y: 20 });
    expect(placeholder('Left')).toBeNull();
    await letGo(source());
    expect(inner).toHaveBeenCalledTimes(1);
    await hold(handle('box'), { x: 20, y: 20 }, { x: 520, y: 20 });
    expect(item('box')).not.toHaveAttribute('data-away');
    await letGo(handle('box'));
    handle('box').focus();
    await press(handle('box'), ' ', 'PageDown');
    expect(item('box')).not.toHaveAttribute('data-away');
  });

  it('finds another cell from the keyboard when the item’s own has no room', async () => {
    setup({ right: { compactor: { ...freeCompactor, preventCollision: true } } });
    handle('sales').focus();
    await press(handle('sales'), ' ', 'PageDown');
    expect(cellOf(placeholder('Right'))).toBe('1 / span 2 | 2 / span 1');
  });
});

describe('placeItem', () => {
  const options = { cols: 4, compactor: verticalCompactor };
  it('puts an item in its box and moves the others out of the way', () => {
    expect(places(placeItem(RIGHT, { i: 'a', x: 1, y: 0, w: 1, h: 2 }, options))).toBe('tasks:0,2,2,1 a:1,0,1,2');
    expect(places(placeItem([], { i: 'a', x: 1, y: 7, w: 1, h: 2 }, options))).toBe('a:1,0,1,2');
  });
  it('has no place where the rows end or a collision is not allowed', () => {
    expect(placeItem(RIGHT, { i: 'a', x: 0, y: 0, w: 1, h: 1 }, { ...options, maxRows: 1 })).toBeNull();
    expect(places(placeItem(RIGHT, { i: 'a', x: 2, y: 0, w: 1, h: 1 }, { ...options, maxRows: 1 }))).toContain('a:2,0');
    const compactor = { ...freeCompactor, preventCollision: true };
    expect(placeItem(RIGHT, { i: 'a', x: 1, y: 0, w: 1, h: 1 }, { cols: 4, compactor })).toBeNull();
  });
});

describe('the background', () => {
  it('draws the cells from the grid’s own measures, on the server too', () => {
    const html = renderToString(
      <GridLayout cols={4} rowHeight={90} gap={[10, 20]} defaultValue={LEFT}>
        <GridLayoutBackground className="bg-accent" />
      </GridLayout>,
    );
    expect(html).toContain('calc((100% + 10px) / 4)');
    expect(html).toContain('#000 0 90px, transparent 0 110px');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('bg-accent');
    expect(html).not.toContain('bg-muted');
  });
});
