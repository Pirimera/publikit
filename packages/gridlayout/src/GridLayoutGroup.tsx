'use client';

import { useContext, useId, useLayoutEffect, useMemo, useState, type ComponentProps, type ReactNode } from 'react';
import { createParts } from '@ui-sdk/react/primitive';
import { cn } from '@publikit/utils';
import { GroupContext } from './group-context';
import { createGroup, type GridLayoutTransfer } from './group';
import { gridLayoutSource } from './grid-layout-source-primitive';
import { DEFAULT_GRID_LAYOUT_LABELS, type GridLayoutLabels } from './labels';

const parts = createParts(gridLayoutSource, { root: 'button' });

export type GridLayoutGroupProps = {
  children?: ReactNode;
  /**
   * Runs once when an item is let go in another grid, before the
   * `onValueChange` of the two grids. `cancel()` puts the item back.
   */
  onTransfer?: (transfer: GridLayoutTransfer) => void;
};

export type GridLayoutSourceProps = Omit<ComponentProps<typeof parts.Root>, 'group' | 'words'> & {
  /** Text for screen readers. What you leave out stays in English. */
  labels?: Partial<GridLayoutLabels>;
};

/**
 * Lets items go from one grid to another. Give each `GridLayout` or
 * `ResponsiveGridLayout` inside a `name`. It adds no element to the page.
 */
function GridLayoutGroup({ children, onTransfer }: GridLayoutGroupProps) {
  const [group] = useState(createGroup);
  useLayoutEffect(() => group.listen(onTransfer), [group, onTransfer]);
  return <GroupContext.Provider value={group}>{children}</GroupContext.Provider>;
}

/**
 * A button that puts a new item on a grid of its `GridLayoutGroup`: drag it
 * there, or press Space and use the arrow keys. A copy follows the pointer.
 * `data-dragging` while a pointer holds the item and `data-grabbed` while the
 * keyboard does.
 */
function GridLayoutSource({ labels: given, className, ...props }: GridLayoutSourceProps) {
  const id = useId();
  const group = useContext(GroupContext);
  const words = useMemo(() => ({ ...DEFAULT_GRID_LAYOUT_LABELS, ...given }), [given]);
  const base = 'cursor-grab touch-none select-none disabled:cursor-default data-[dragging]:cursor-grabbing';
  return (
    <>
      <parts.Root
        group={group ?? undefined}
        words={words}
        aria-describedby={id}
        className={typeof className === 'function' ? (state) => cn(base, className(state)) : cn(base, className)}
        {...props}
      />
      <span id={id} hidden>
        {words.moveInstructions} {words.transferInstructions}
      </span>
    </>
  );
}

export { GridLayoutGroup, GridLayoutSource };
