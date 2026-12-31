import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test';
import { createRef, StrictMode, useLayoutEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { settle } from '@ui-sdk/core/testing';
import {
  GridLayoutHandle,
  GridLayoutItem,
  ResponsiveGridLayout,
  readingOrder,
  useGridLayoutBreakpoint,
  type GridLayoutValue,
  type GridLayoutValues,
  type ResponsiveGridLayoutProps,
} from '../src';

type Size = 'wide' | 'narrow';
const BREAKPOINTS = { wide: 600, narrow: 0 };
const COLS = { wide: 4, narrow: 2 };
const WIDE: GridLayoutValue = [
  { i: 'sales', x: 0, y: 0, w: 2, h: 1 },
  { i: 'costs', x: 2, y: 0, w: 2, h: 1 },
  { i: 'notes', x: 0, y: 1, w: 2, h: 1 },
];

let width = 800;
let observers = new Set<() => void>();
const original = {
  width: Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth'),
  observer: globalThis.ResizeObserver,
};
beforeEach(() => {
  width = 800;
  observers = new Set();
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get: () => width });
  globalThis.ResizeObserver = class {
    run: () => void;
    constructor(callback: ResizeObserverCallback) {
      this.run = () => callback([], this as unknown as ResizeObserver);
    }
    observe() {
      observers.add(this.run);
    }
    disconnect() {
      observers.delete(this.run);
    }
  } as unknown as typeof ResizeObserver;
});
afterEach(() => {
  if (original.width) Object.defineProperty(HTMLElement.prototype, 'offsetWidth', original.width);
  globalThis.ResizeObserver = original.observer;
});

function resizeTo(next: number) {
  width = next;
  act(() => observers.forEach((run) => run()));
}

const places = (layout?: GridLayoutValue) => layout?.map(({ i, x, y, w, h }) => `${i}:${x},${y},${w},${h}`).join(' ');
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
const item = (name: string) => screen.getByTestId(name);
const move = (name: string) => screen.getByRole('button', { name: `Move ${name}` });
const cell = (name: string) => `${item(name).style.gridColumn} | ${item(name).style.gridRow}`;
const columns = () => Number(/^repeat\((\d+),/.exec(screen.getByRole('list').style.gridTemplateColumns)?.[1]);

const items = ({ layout }: { layout: GridLayoutValue }) =>
  readingOrder(layout).map((i) => (
    <GridLayoutItem key={i} value={i} label={i} data-testid={i}>
      <GridLayoutHandle />
    </GridLayoutItem>
  ));

function Grid(props: Partial<ResponsiveGridLayoutProps<Size>>) {
  return (
    <ResponsiveGridLayout<Size>
      aria-label="Overview"
      breakpoints={BREAKPOINTS}
      cols={COLS}
      defaultValue={{ wide: WIDE }}
      {...props}
    >
      {items}
    </ResponsiveGridLayout>
  );
}

describe('the breakpoint', () => {
  it('follows the width of the grid, without reporting a layout change', () => {
    const onBreakpointChange = mock();
    const onWidthChange = mock();
    const onValueChange = mock();
    render(<Grid {...{ onBreakpointChange, onWidthChange, onValueChange }} />);
    expect(columns()).toBe(4);
    expect(onBreakpointChange).not.toHaveBeenCalled();
    resizeTo(700);
    expect(onBreakpointChange).not.toHaveBeenCalled();
    resizeTo(500);
    expect(columns()).toBe(2);
    expect(cell('costs')).toBe('1 / span 2 | 2 / span 1');
    expect(cell('notes')).toBe('1 / span 2 | 3 / span 1');
    resizeTo(800);
    expect(cell('costs')).toBe('3 / span 2 | 1 / span 1');
    expect(onBreakpointChange.mock.calls).toEqual([['narrow'], ['wide']]);
    expect(onWidthChange.mock.calls).toEqual([[800], [700], [500], [800]]);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('is measured before the browser paints', async () => {
    width = 300;
    const env = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
    const before = env.IS_REACT_ACT_ENVIRONMENT;
    // ct runs every effect at once, which would hide a measure that comes too late.
    env.IS_REACT_ACT_ENVIRONMENT = false;
    const page = document.body.appendChild(document.createElement('div'));
    const root = createRoot(page);
    try {
      // Runs right after the grid is in the page, before a frame or a passive effect.
      const first = new Promise<number>((done) => {
        new MutationObserver((_changes, observer) => {
          observer.disconnect();
          done(columns());
        }).observe(page, { childList: true });
      });
      root.render(<Grid />);
      expect(await first).toBe(2);
    } finally {
      root.unmount();
      page.remove();
      env.IS_REACT_ACT_ENVIRONMENT = before;
    }
  });

  it('is reported once, in strict mode too', () => {
    width = 300;
    const onBreakpointChange = mock();
    render(
      <StrictMode>
        <Grid onBreakpointChange={onBreakpointChange} />
      </StrictMode>,
    );
    expect(columns()).toBe(2);
    expect(onBreakpointChange.mock.calls).toEqual([['narrow']]);
  });

  it('renders the widest on the server, or the one the host expects', () => {
    expect(renderToString(<Grid />)).toContain('repeat(4, minmax(0, 1fr))');
    const html = renderToString(<Grid defaultBreakpoint="narrow" />);
    expect(html).toContain('repeat(2, minmax(0, 1fr))');
    expect(html.replaceAll(' ', '')).toContain('grid-column:1/span2;grid-row:2/span1');
  });

  it('stays the same while the grid is hidden', () => {
    const onBreakpointChange = mock();
    render(<Grid onBreakpointChange={onBreakpointChange} />);
    resizeTo(0);
    expect(columns()).toBe(4);
    expect(onBreakpointChange).not.toHaveBeenCalled();
  });

  it('can be the host’s', () => {
    const onBreakpointChange = mock();
    render(<Grid breakpoint="narrow" onBreakpointChange={onBreakpointChange} />);
    expect(columns()).toBe(2);
    // It still says what the width calls for.
    expect(onBreakpointChange.mock.calls).toEqual([['wide']]);
  });

  it('is measured again when the breakpoints change', () => {
    const view = render(<Grid />);
    view.rerender(<Grid breakpoints={{ wide: 900, narrow: 0 }} />);
    expect(columns()).toBe(2);
  });

  it('uses the names and columns of react-grid-layout by default', () => {
    width = 1000;
    render(<ResponsiveGridLayout defaultValue={{ lg: WIDE }}>{items}</ResponsiveGridLayout>);
    expect(columns()).toBe(10);
    resizeTo(480);
    expect(columns()).toBe(2);
  });

  it('sets the row height and the gap too', () => {
    render(<Grid rowHeight={{ wide: 80, narrow: 60 }} gap={{ wide: [20, 10], narrow: 4 }} />);
    const { style } = screen.getByRole('list');
    expect([style.gridAutoRows, style.columnGap, style.rowGap]).toEqual(['80px', '20px', '10px']);
    resizeTo(500);
    expect([style.gridAutoRows, style.columnGap, style.rowGap]).toEqual(['60px', '4px', '4px']);
  });
});

describe('changes', () => {
  it('saves only the layout of the breakpoint somebody changed', async () => {
    const onValueChange = mock();
    width = 500;
    render(<Grid onValueChange={onValueChange} />);
    move('sales').focus();
    await press(move('sales'), ' ', 'ArrowDown', ' ');
    expect(onValueChange).toHaveBeenCalledTimes(1);
    const [value, details] = onValueChange.mock.calls[0] as [GridLayoutValues<Size>, Record<string, unknown>];
    expect(value.wide).toBe(WIDE);
    expect(places(value.narrow)).toBe('sales:0,1,2,1 costs:0,0,2,1 notes:0,2,2,1');
    expect(details).toMatchObject({ reason: 'move-key', item: 'sales', breakpoint: 'narrow' });
    // The grid keeps both when nobody controls it.
    resizeTo(800);
    expect(cell('sales')).toBe('1 / span 2 | 1 / span 1');
    resizeTo(500);
    expect(cell('sales')).toBe('1 / span 2 | 2 / span 1');
  });

  it('goes back when the host cancels', async () => {
    render(<Grid onValueChange={(_value, details) => details.cancel()} />);
    move('sales').focus();
    await press(move('sales'), ' ', 'ArrowDown', ' ');
    expect(cell('sales')).toBe('1 / span 2 | 1 / span 1');
  });

  it('shows what the host passes', async () => {
    const onValueChange = mock();
    const value = { wide: WIDE };
    const view = render(<Grid value={value} onValueChange={onValueChange} />);
    move('sales').focus();
    await press(move('sales'), ' ', 'ArrowDown', ' ');
    const [next] = onValueChange.mock.calls[0];
    view.rerender(<Grid value={next} />);
    await rest();
    expect(cell('sales')).toBe('1 / span 2 | 2 / span 1');
    view.rerender(<Grid value={value} />);
    expect(cell('sales')).toBe('1 / span 2 | 1 / span 1');
  });

  it('puts an item back that is picked up when the breakpoint changes', async () => {
    const onValueChange = mock();
    render(<Grid onValueChange={onValueChange} />);
    move('sales').focus();
    await press(move('sales'), ' ', 'ArrowDown');
    resizeTo(500);
    await rest();
    expect(item('sales')).not.toHaveAttribute('data-grabbed');
    expect(cell('sales')).toBe('1 / span 2 | 1 / span 1');
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe('refs', () => {
  it('gives the host the grid, in its first layout effect too', () => {
    const object = createRef<HTMLDivElement>();
    const early: (string | null | undefined)[] = [];
    let renders = 0;
    function Host() {
      renders++;
      const ref = useRef<HTMLDivElement>(null);
      useLayoutEffect(() => {
        early.push(ref.current?.getAttribute('role'));
      }, []);
      // An inline function is a new ref on each render.
      return (
        <>
          <Grid ref={(el) => void (ref.current = el)} />
          <Grid ref={object} />
        </>
      );
    }
    const view = render(<Host />);
    expect(early).toEqual(['list']);
    expect(object.current).toBe(screen.getAllByRole('list')[1] as HTMLDivElement);
    expect(renders).toBe(1);
    view.unmount();
    expect(object.current).toBeNull();
    expect(observers.size).toBe(0);
  });

  it('measures any element with the hook', () => {
    function Panel() {
      const { ref, breakpoint } = useGridLayoutBreakpoint({ breakpoints: { big: 600, small: 0 } });
      return <div ref={(el) => ref(el)}>{breakpoint}</div>;
    }
    render(<Panel />);
    expect(screen.getByText('big')).toBeVisible();
    resizeTo(600);
    expect(screen.getByText('small')).toBeVisible();
  });
});
