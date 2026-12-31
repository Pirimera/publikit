'use client';

import { createContext, Fragment, useContext, useId, useMemo, type ComponentProps, type ReactNode } from 'react';
import { createParts } from '@ui-sdk/react/primitive';
import { cn } from '@publikit/utils';
import type { GridLayoutAxis } from './core/types';
import { gridLayout } from './grid-layout-primitive';
import { GroupContext } from './group-context';
import { DEFAULT_GRID_LAYOUT_LABELS, messageFrom, type GridLayoutLabels } from './labels';

const parts = createParts(gridLayout, {
  root: 'div',
  item: 'div',
  handle: 'button',
  resizer: 'button',
  placeholder: 'div',
  background: 'div',
});

type GridContext = { labels: GridLayoutLabels; moveHint?: string; resizeHint?: string };

const LabelsContext = createContext<GridContext>({ labels: DEFAULT_GRID_LAYOUT_LABELS });
const ItemContext = createContext('');

function withClassName<State>(
  base: string,
  className: string | ((state: State) => string | undefined) | undefined,
) {
  return typeof className === 'function' ? (state: State) => cn(base, className(state)) : cn(base, className);
}

// A background lies under the placeholder, but not under what is behind the grid.
const ROOT_CLASS = 'relative has-[>[data-slot=grid-layout-background]]:isolate';

export type GridLayoutProps = Omit<ComponentProps<typeof parts.Root>, 'children' | 'message' | 'group'> & {
  /** `GridLayoutItem`s, one for each item of the layout. */
  children?: ReactNode;
  /** Text for screen readers. What you leave out stays in English. */
  labels?: Partial<GridLayoutLabels>;
  /** What marks the cells a dragged item will land on. Defaults to a `GridLayoutPlaceholder`. */
  placeholder?: ReactNode;
};
export type GridLayoutItemProps = Omit<ComponentProps<typeof parts.Item>, 'children'> & {
  children?: ReactNode;
  /** Draws the control for one edge or corner. Defaults to a `GridLayoutResizer`. */
  renderResizer?: (axis: GridLayoutAxis) => ReactNode;
};
export type GridLayoutHandleProps = ComponentProps<typeof parts.Handle>;
export type GridLayoutResizerProps = Omit<ComponentProps<typeof parts.Resizer>, 'id'>;
export type GridLayoutPlaceholderProps = ComponentProps<typeof parts.Placeholder>;
export type GridLayoutBackgroundProps = ComponentProps<typeof parts.Background>;

/**
 * A grid of items people move and resize by dragging or with the keyboard,
 * on UI SDK `bindDrag`. The rest make room and close up. Items sit on a CSS
 * grid, so the first render needs no measuring and a right to left page
 * mirrors it. Name the grid with `aria-label`.
 */
function GridLayout({ labels: given, placeholder, className, children, ...props }: GridLayoutProps) {
  const id = useId();
  const group = useContext(GroupContext) ?? undefined;
  const shares = group !== undefined && props.name !== undefined;
  const context = useMemo(
    () => ({
      labels: { ...DEFAULT_GRID_LAYOUT_LABELS, ...given },
      moveHint: `${id}-move`,
      resizeHint: `${id}-resize`,
    }),
    [given, id],
  );
  const message = useMemo(() => messageFrom(context.labels), [context]);
  return (
    <LabelsContext.Provider value={context}>
      <parts.Root message={message} group={group} className={withClassName(ROOT_CLASS, className)} {...props}>
        {children}
        {placeholder === undefined ? <GridLayoutPlaceholder /> : placeholder}
      </parts.Root>
      <span id={context.moveHint} hidden>
        {context.labels.moveInstructions}
        {shares ? ` ${context.labels.transferInstructions}` : null}
      </span>
      <span id={context.resizeHint} hidden>
        {context.labels.resizeInstructions}
      </span>
    </LabelsContext.Provider>
  );
}

/**
 * One item. `value` is its key in the layout and `label` its name for screen
 * readers. `data-dragging` or `data-resizing` while a pointer holds it, and
 * `data-grabbed` while the keyboard does. In a `GridLayoutGroup` a copy with
 * `data-drag-preview` follows the pointer.
 */
function GridLayoutItem({ className, children, renderResizer, ...props }: GridLayoutItemProps) {
  return (
    <ItemContext.Provider value={props.label ?? props.value}>
      <parts.Item
        className={withClassName(
          'relative min-h-0 min-w-0 data-[away]:pointer-events-none data-[away]:absolute data-[away]:inset-0 data-[away]:opacity-0 data-[floating]:pointer-events-none data-[floating]:opacity-0 data-[drag-from=item]:cursor-grab data-[dragging]:z-20 data-[dragging]:cursor-grabbing data-[dragging]:select-none data-[dragging]:translate-x-(--grid-layout-x) data-[dragging]:translate-y-(--grid-layout-y) data-[grabbed]:z-10 data-[resizing]:z-20 data-[resizing]:h-(--grid-layout-h) data-[resizing]:w-(--grid-layout-w) data-[resizing]:select-none data-[resizing]:translate-x-(--grid-layout-x) data-[resizing]:translate-y-(--grid-layout-y)',
          className,
        )}
        {...props}
      >
        {({ resizeHandles }) => {
          // One stop for the Tab key: the corner that reaches both sizes, or the first there is.
          const main = resizeHandles.includes('se') ? 'se' : resizeHandles[0];
          return (
            <>
              {children}
              {resizeHandles.map((axis) =>
                renderResizer ? (
                  <Fragment key={axis}>{renderResizer(axis)}</Fragment>
                ) : (
                  <GridLayoutResizer
                    key={axis}
                    axis={axis}
                    {...(axis === main ? {} : { tabIndex: -1, 'aria-hidden': true })}
                  />
                ),
              )}
            </>
          );
        }}
      </parts.Item>
    </ItemContext.Provider>
  );
}

/**
 * The button that moves its item: drag it, or press Space and use the arrow
 * keys. Without one an item can't be moved from the keyboard. Disabled while
 * the item can't move.
 */
function GridLayoutHandle({ className, ...props }: GridLayoutHandleProps) {
  const { labels, moveHint } = useContext(LabelsContext);
  const item = useContext(ItemContext);
  return (
    <parts.Handle
      aria-label={labels.move(item)}
      aria-describedby={moveHint}
      className={withClassName(
        'cursor-grab touch-none select-none disabled:cursor-default data-[grabbed]:cursor-grabbing',
        className,
      )}
      {...props}
    />
  );
}

const RESIZER_CLASS: Record<GridLayoutAxis, string> = {
  n: 'inset-x-0 top-0 h-2 cursor-ns-resize',
  s: 'inset-x-0 bottom-0 h-2 cursor-ns-resize',
  e: 'inset-y-0 end-0 w-2 cursor-ew-resize',
  w: 'inset-y-0 start-0 w-2 cursor-ew-resize',
  ne: 'end-0 top-0 size-5 cursor-nesw-resize rtl:cursor-nwse-resize',
  nw: 'start-0 top-0 size-5 cursor-nwse-resize rtl:cursor-nesw-resize',
  se: 'bottom-0 end-0 size-5 cursor-nwse-resize rtl:cursor-nesw-resize after:absolute after:bottom-1 after:end-1 after:size-2 after:border-b-2 after:border-e-2 after:border-muted-foreground/60',
  sw: 'bottom-0 start-0 size-5 cursor-nesw-resize rtl:cursor-nwse-resize after:absolute after:bottom-1 after:start-1 after:size-2 after:border-b-2 after:border-s-2 after:border-muted-foreground/60',
};

/**
 * Resizes its item from the edge or corner `axis`: drag it, or focus it and
 * use the arrow keys. `e` is the end of the row, so it is on the left in a
 * right to left grid. Items draw these themselves for the grid's `resizeHandles`.
 */
function GridLayoutResizer({ axis, className, ...props }: GridLayoutResizerProps) {
  const id = useId();
  const { labels, resizeHint } = useContext(LabelsContext);
  const item = useContext(ItemContext);
  return (
    <parts.Resizer
      id={id}
      axis={axis}
      aria-label={labels.resize(item)}
      aria-describedby={resizeHint}
      className={withClassName(
        cn(
          'absolute z-10 touch-none select-none rounded-sm outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
          RESIZER_CLASS[axis],
        ),
        className,
      )}
      {...props}
    />
  );
}

/** Marks the cells a dragged or resized item will take. Only there while a pointer holds one, or an item from elsewhere is here. */
function GridLayoutPlaceholder({ className, ...props }: GridLayoutPlaceholderProps) {
  return (
    <parts.Placeholder
      className={withClassName(
        'pointer-events-none rounded-md border border-dashed border-primary/50 bg-primary/10',
        className,
      )}
      {...props}
    />
  );
}

/**
 * Draws the empty cells. Put it first in the grid, before the items, and give
 * it a color with `className`. It covers the height of the grid.
 */
function GridLayoutBackground({ className, ...props }: GridLayoutBackgroundProps) {
  return <parts.Background className={withClassName('pointer-events-none -z-10 bg-muted', className)} {...props} />;
}

export {
  GridLayout,
  GridLayoutItem,
  GridLayoutHandle,
  GridLayoutResizer,
  GridLayoutPlaceholder,
  GridLayoutBackground,
};
