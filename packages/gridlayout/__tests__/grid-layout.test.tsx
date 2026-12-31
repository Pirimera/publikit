import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test';
import { useState } from 'react';
import { renderToString } from 'react-dom/server';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { checkServer, settle } from '@ui-sdk/core/testing';
import {
  GridLayout,
  GridLayoutHandle,
  GridLayoutItem,
  aspectRatio,
  overlaps,
  type GridLayoutConstraint,
  type GridLayoutProps,
  GridLayoutResizer,
  readingOrder,
  type GridLayoutValue,
} from '../src';
import { gridLayout } from '../src/grid-layout-primitive';

// Four columns of 90 with gaps of 10, so a column or a row is 100 pixels.
const WIDTH = 390;
const START: GridLayoutValue = [
  { i: 'sales', x: 0, y: 0, w: 2, h: 1 },
  { i: 'costs', x: 2, y: 0, w: 2, h: 1 },
  { i: 'notes', x: 0, y: 1, w: 2, h: 1 },
];

const original = {
  rect: HTMLElement.prototype.getBoundingClientRect,
  width: Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth'),
  client: Object.getOwnPropertyDescriptor(Element.prototype, 'clientWidth'),
};
beforeEach(() => {
  HTMLElement.prototype.getBoundingClientRect = () => new DOMRect(0, 0, WIDTH, 300);
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get: () => WIDTH });
  Object.defineProperty(Element.prototype, 'clientWidth', { configurable: true, get: () => WIDTH });
});
afterEach(() => {
  HTMLElement.prototype.getBoundingClientRect = original.rect;
  if (original.width) Object.defineProperty(HTMLElement.prototype, 'offsetWidth', original.width);
  if (original.client) Object.defineProperty(Element.prototype, 'clientWidth', original.client);
  document.documentElement.removeAttribute('dir');
});

const places = (layout: GridLayoutValue) => layout.map(({ i, x, y, w, h }) => `${i}:${x},${y},${w},${h}`).join(' ');

type Seen = { value?: GridLayoutValue; details?: { reason: string; item: string } };

function setup(props: Partial<GridLayoutProps> = {}, start = START) {
  const seen: Seen = {};
  const onValueChange = mock((value: GridLayoutValue, details: NonNullable<Seen['details']>) => {
    seen.value = value;
    seen.details = details;
  });
  function Host() {
    const [value, setValue] = useState(start);
    return (
      <GridLayout
        aria-label="Overview"
        cols={4}
        rowHeight={90}
        gap={10}
        value={value}
        onValueChange={(next, details) => {
          onValueChange(next, details);
          setValue(next);
        }}
        {...props}
      >
        {readingOrder(value).map((i) => (
          <GridLayoutItem key={i} value={i} label={i[0].toUpperCase() + i.slice(1)} data-testid={i}>
            <GridLayoutHandle />
            <input aria-label={`${i} note`} />
          </GridLayoutItem>
        ))}
      </GridLayout>
    );
  }
  return { ...render(<Host />), onValueChange, seen };
}

const item = (name: string) => screen.getByTestId(name);
const move = (name: string) => screen.getByRole('button', { name: `Move ${name}` });
const resize = (name: string) => screen.getByRole('button', { name: `Resize ${name}` });
const cell = (name: string) => `${item(name).style.gridColumn} | ${item(name).style.gridRow}`;
const placeholder = () => document.querySelector<HTMLElement>('[data-slot="grid-layout-placeholder"]');
/** Waits for the text a screen reader reads. */
const heard = (text: string) =>
  waitFor(() => expect(document.querySelector('[aria-live="assertive"]')?.textContent).toBe(text));

/** Waits for the changes and frames that are on their way. */
const rest = () =>
  act(async () => {
    await settle();
  });

async function press(el: Element, ...keys: string[]) {
  for (const key of keys) {
    act(() => {
      fireEvent.keyDown(el, { key });
      fireEvent.keyUp(el, { key });
    });
  }
  await rest();
}

const at = (x: number, y: number) => ({ clientX: x, clientY: y, button: 0, pointerId: 1, isPrimary: true, bubbles: true });
async function drag(el: Element, dx: number, dy: number, { drop = true } = {}) {
  act(() => void fireEvent.pointerDown(el, { ...at(50, 50), buttons: 1 }));
  act(() => void fireEvent.pointerMove(el, { ...at(50 + Math.sign(dx) * 5, 50 + Math.sign(dy) * 5), buttons: 1 }));
  act(() => void fireEvent.pointerMove(el, { ...at(50 + dx, 50 + dy), buttons: 1 }));
  await rest();
  if (!drop) return;
  act(() => void fireEvent.pointerUp(el, at(50 + dx, 50 + dy)));
  await rest();
}

describe('rendering', () => {
  it('places items on a CSS grid without measuring, on the server too', () => {
    const html = renderToString(
      <GridLayout aria-label="Overview" cols={4} rowHeight={90} gap={[10, 20]} defaultValue={START}>
        <GridLayoutItem value="costs" label="Costs">Costs</GridLayoutItem>
      </GridLayout>,
    );
    expect(html).toContain('repeat(4, minmax(0, 1fr))');
    expect(html.replaceAll(' ', '')).toContain('grid-column:3/span2');
    expect(html).toContain('row-gap:20px');
  });

  it('is a named list with one tab stop to move and one to resize each item', () => {
    setup({ resizeHandles: ['n', 'se', 'w'] });
    expect(screen.getByRole('list', { name: 'Overview' })).toBeVisible();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(move('Sales')).toHaveAccessibleDescription(/Space or Enter to pick up/);
    expect(item('sales').querySelectorAll('[data-slot="grid-layout-resizer"]')).toHaveLength(3);
    expect(item('sales').querySelectorAll('[data-slot="grid-layout-resizer"]:not([tabindex="-1"])')).toHaveLength(1);
    expect(resize('Sales')).toHaveAttribute('data-axis', 'se');
  });

  it('reads no browser API while rendering', () => {
    const html = checkServer(
      gridLayout,
      { defaultValue: START, cols: 4 },
      '<root><item value="costs" label="Costs"><handle></handle><resizer id="r" axis="se"></resizer></item><placeholder></placeholder></root>',
    );
    expect(html).toContain('grid-column:3 / span 2');
  });

  it('takes a custom resizer', async () => {
    const onValueChange = mock();
    render(
      <GridLayout cols={4} defaultValue={START} resizeHandles={['e']} onValueChange={onValueChange}>
        <GridLayoutItem
          value="notes"
          label="Notes"
          renderResizer={(axis) => (
            <GridLayoutResizer axis={axis} aria-label="Wider">
              ⇔
            </GridLayoutResizer>
          )}
        />
      </GridLayout>,
    );
    await press(screen.getByRole('button', { name: 'Wider' }), 'ArrowRight');
    expect(places(onValueChange.mock.calls[0][0])).toContain('notes:0,1,3,1');
  });

  it('shows a saved layout with gaps closed up without reporting a change', () => {
    const { onValueChange } = setup({}, [{ i: 'sales', x: 0, y: 5, w: 1, h: 1 }]);
    expect(cell('sales')).toBe('1 / span 1 | 1 / span 1');
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe('keyboard', () => {
  it('picks up, moves past what changes nothing, and drops in one change', async () => {
    const { onValueChange, seen } = setup();
    move('Sales').focus();
    await press(move('Sales'), ' ');
    expect(move('Sales')).toHaveAttribute('aria-pressed', 'true');
    await heard('Picked up Sales, column 1, row 1.');
    await press(move('Sales'), 'ArrowDown');
    expect(cell('sales')).toBe('1 / span 2 | 2 / span 1');
    expect(cell('notes')).toBe('1 / span 2 | 1 / span 1');
    await heard('Sales, column 1, row 2.');
    expect(onValueChange).not.toHaveBeenCalled();
    await press(move('Sales'), 'Enter');
    expect(places(seen.value ?? [])).toBe('sales:0,1,2,1 costs:2,0,2,1 notes:0,0,2,1');
    expect(seen.details).toMatchObject({ reason: 'move-key', item: 'sales' });
    expect(onValueChange).toHaveBeenCalledTimes(1);
    // The host renders in reading order, so the drop moved the item in the page.
    expect(screen.getAllByRole('listitem').map((el) => el.dataset.testid)).toEqual(['notes', 'costs', 'sales']);
    expect(move('Sales')).toHaveFocus();
    await heard('Dropped Sales at column 1, row 2.');
  });

  it('puts the item back on Escape and when focus leaves', async () => {
    const { onValueChange } = setup();
    move('Sales').focus();
    await press(move('Sales'), ' ', 'ArrowDown', 'Escape');
    expect(cell('sales')).toBe('1 / span 2 | 1 / span 1');
    await heard('Sales is back at column 1, row 1.');
    await press(move('Sales'), ' ', 'ArrowDown');
    act(() => screen.getByLabelText('costs note').focus());
    expect(cell('sales')).toBe('1 / span 2 | 1 / span 1');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('says when an item is at the edge, and leaves arrows alone until it is picked up', async () => {
    setup();
    move('Sales').focus();
    expect(fireEvent.keyDown(move('Sales'), { key: 'ArrowDown' })).toBe(true);
    await press(move('Sales'), ' ', 'ArrowLeft');
    await heard('Sales can’t go further.');
  });

  it('reaches the last column', async () => {
    const { seen } = setup({}, [{ i: 'sales', x: 2, y: 0, w: 1, h: 1 }]);
    move('Sales').focus();
    await press(move('Sales'), ' ', 'ArrowRight', ' ');
    expect(places(seen.value ?? [])).toBe('sales:3,0,1,1');
  });

  it('resizes with the arrows, one change for each', async () => {
    const { seen, onValueChange } = setup();
    resize('Notes').focus();
    await press(resize('Notes'), 'ArrowRight', 'ArrowDown');
    expect(places(seen.value ?? [])).toBe('sales:0,0,2,1 costs:2,0,2,1 notes:0,1,3,2');
    expect(seen.details).toMatchObject({ reason: 'resize-key', item: 'notes' });
    expect(onValueChange).toHaveBeenCalledTimes(2);
    await heard('Notes, 3 columns wide, 2 rows high.');
    await press(resize('Notes'), 'ArrowUp', 'ArrowUp');
    await heard('Notes can’t go further.');
  });

  it('follows the reading direction', async () => {
    document.documentElement.dir = 'rtl';
    const { seen } = setup();
    screen.getByRole('list').style.direction = 'rtl';
    for (const el of document.querySelectorAll<HTMLElement>('button')) el.style.direction = 'rtl';
    resize('Notes').focus();
    await press(resize('Notes'), 'ArrowLeft');
    expect(places(seen.value ?? [])).toContain('notes:0,1,3,1');
  });
});

describe('pointer', () => {
  it('drags by the handle, marks where it lands and reports once', async () => {
    const drafts: (string | null)[] = [];
    const { seen, onValueChange } = setup({ onDraftChange: (draft) => drafts.push(draft && places(draft.layout)) });
    await drag(move('Sales'), 0, 100, { drop: false });
    expect(item('sales')).toHaveAttribute('data-dragging');
    expect(item('sales').style.getPropertyValue('--grid-layout-y')).toBe('100px');
    expect(cell('sales')).toBe('1 / span 2 | 1 / span 1');
    expect(placeholder()?.style.gridRow).toBe('2 / span 1');
    expect(onValueChange).not.toHaveBeenCalled();
    act(() => void fireEvent.pointerUp(move('Sales'), at(50, 150)));
    await rest();
    expect(places(seen.value ?? [])).toBe('sales:0,1,2,1 costs:2,0,2,1 notes:0,0,2,1');
    expect(seen.details).toMatchObject({ reason: 'drag', item: 'sales' });
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(placeholder()).toBeNull();
    expect(item('sales').style.getPropertyValue('--grid-layout-y')).toBe('');
    expect(drafts.at(-1)).toBeNull();
  });

  it('puts everything back on Escape', async () => {
    const { onValueChange } = setup();
    await drag(move('Sales'), 0, 100, { drop: false });
    act(() => void fireEvent.keyDown(document.body, { key: 'Escape' }));
    await rest();
    expect(cell('notes')).toBe('1 / span 2 | 2 / span 1');
    expect(item('sales')).not.toHaveAttribute('data-dragging');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('resizes from a corner within the item’s limits', async () => {
    const { seen } = setup({}, [{ i: 'sales', x: 0, y: 0, w: 1, h: 1, maxW: 3 }]);
    await drag(resize('Sales'), 500, 110, { drop: false });
    expect(item('sales')).toHaveAttribute('data-resizing');
    expect(item('sales').style.getPropertyValue('--grid-layout-w')).toBe('290px');
    act(() => void fireEvent.pointerUp(resize('Sales'), at(550, 160)));
    await rest();
    expect(places(seen.value ?? [])).toBe('sales:0,0,3,2');
    expect(seen.details).toMatchObject({ reason: 'resize' });
  });

  it('drags from anywhere on the item but its controls when asked', async () => {
    const { onValueChange } = setup({ dragFrom: 'item' });
    await drag(screen.getByLabelText('sales note'), 0, 100);
    expect(onValueChange).not.toHaveBeenCalled();
    await drag(item('sales'), 0, 100);
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it('mirrors columns in a right to left grid', async () => {
    const { seen } = setup({ dir: 'rtl' }, [{ i: 'sales', x: 0, y: 0, w: 1, h: 1 }]);
    screen.getByRole('list').style.direction = 'rtl';
    await drag(move('Sales'), -200, 0, { drop: false });
    expect(item('sales').style.getPropertyValue('--grid-layout-x')).toBe('-200px');
    act(() => void fireEvent.pointerUp(move('Sales'), at(-150, 50)));
    await rest();
    expect(places(seen.value ?? [])).toBe('sales:2,0,1,1');
    await drag(resize('Sales'), -100, 0);
    expect(places(seen.value ?? [])).toBe('sales:2,0,2,1');
  });

  it('needs the handle by default', async () => {
    const { onValueChange } = setup();
    await drag(item('sales'), 0, 100);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe('limits', () => {
  const limited = (constraints: GridLayoutConstraint[], grid: Partial<GridLayoutProps> = {}) => {
    const onValueChange = mock();
    render(
      <GridLayout cols={4} rowHeight={90} gap={10} defaultValue={START} onValueChange={onValueChange} {...grid}>
        <GridLayoutItem value="sales" label="Sales" constraints={constraints}>
          <GridLayoutHandle />
        </GridLayoutItem>
        <GridLayoutItem value="notes" label="Notes">
          <GridLayoutHandle />
        </GridLayoutItem>
      </GridLayout>,
    );
    return () => places(onValueChange.mock.calls.at(-1)?.[0] ?? START);
  };

  it('holds one item to constraints of its own, by pointer and by key', async () => {
    const now = limited([aspectRatio(1)]);
    await drag(resize('Sales'), 100, 0);
    expect(now()).toContain('sales:0,0,3,3');
    await press(resize('Sales'), 'ArrowLeft');
    expect(now()).toContain('sales:0,0,2,2');
    await press(resize('Notes'), 'ArrowRight');
    expect(now()).toMatch(/notes:0,\d,3,1/);
  });

  it('runs them after the grid’s and tells them where everything started', async () => {
    const seen: string[] = [];
    const spy = (name: string): GridLayoutConstraint => ({
      position: (item, to, { layout }) => {
        seen.push(name);
        expect(places(layout)).toBe(places(START));
        // Not over the costs.
        return layout.some((other) => other.i === 'costs' && overlaps(other, { ...item, ...to })) ? item : to;
      },
    });
    const now = limited([spy('item')], { constraints: [spy('grid')] });
    await drag(move('Sales'), 200, 0);
    expect(seen.slice(0, 2)).toEqual(['grid', 'item']);
    expect(now()).toBe(places(START));
    move('Sales').focus();
    await press(move('Sales'), ' ', 'ArrowRight');
    await heard('Sales can’t go further.');
  });

  it('starts a drag after the distance the host sets', async () => {
    const now = limited([], { dragThreshold: 150 });
    await drag(move('Sales'), 0, 100);
    expect(now()).toBe(places(START));
    await drag(move('Sales'), 0, 200);
    expect(now()).not.toBe(places(START));
  });
});

describe('ownership', () => {
  it('shows the old layout again when the host keeps it', async () => {
    const onValueChange = mock();
    setup({ value: START, onValueChange });
    move('Sales').focus();
    await press(move('Sales'), ' ', 'ArrowDown', ' ');
    expect(onValueChange).toHaveBeenCalledTimes(1);
    await act(() => new Promise<void>((done) => setTimeout(done, 1100)));
    expect(cell('sales')).toBe('1 / span 2 | 1 / span 1');
  });

  it('goes back at once when the host cancels', async () => {
    render(
      <GridLayout cols={4} defaultValue={START} onValueChange={(_value, details) => details.cancel()}>
        <GridLayoutItem value="sales" label="Sales" data-testid="sales">
          <GridLayoutHandle />
        </GridLayoutItem>
      </GridLayout>,
    );
    move('Sales').focus();
    await press(move('Sales'), ' ', 'ArrowDown', ' ');
    expect(cell('sales')).toBe('1 / span 2 | 1 / span 1');
  });

  it('locks a disabled grid and static items, and lets an item opt out or in', () => {
    const { unmount } = setup({ disabled: true });
    expect(move('Sales')).toBeDisabled();
    expect(screen.queryByRole('button', { name: /Resize/ })).toBeNull();
    unmount();
    setup({ canResize: false }, [
      { i: 'sales', x: 0, y: 0, w: 1, h: 1, static: true, isResizable: true },
      { i: 'costs', x: 1, y: 0, w: 1, h: 1, isDraggable: false, isResizable: true },
      { i: 'notes', x: 2, y: 0, w: 1, h: 1 },
    ]);
    expect(move('Sales')).toBeDisabled();
    expect(item('sales')).toHaveAttribute('data-static');
    expect(move('Costs')).toBeDisabled();
    expect(move('Notes')).toBeEnabled();
    expect(screen.getAllByRole('button', { name: /Resize/ })).toEqual([resize('Costs')]);
  });

  it('ends a move when the grid is disabled under it', async () => {
    const view = render(<Toggle disabled={false} />);
    move('Sales').focus();
    await press(move('Sales'), ' ', 'ArrowDown');
    view.rerender(<Toggle disabled />);
    expect(cell('sales')).toBe('1 / span 2 | 1 / span 1');
    expect(item('sales')).not.toHaveAttribute('data-grabbed');
  });

  it('takes the host’s words', async () => {
    setup({ labels: { move: (name) => `${name} taşı`, grabbed: (name) => `${name} alındı` } });
    const handle = screen.getByRole('button', { name: 'Sales taşı' });
    handle.focus();
    await press(handle, ' ');
    await heard('Sales alındı');
  });
});

function Toggle({ disabled }: { disabled: boolean }) {
  return (
    <GridLayout cols={4} defaultValue={START} disabled={disabled}>
      <GridLayoutItem value="sales" label="Sales" data-testid="sales">
        <GridLayoutHandle />
      </GridLayoutItem>
    </GridLayout>
  );
}
