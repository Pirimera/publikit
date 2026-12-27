"use client";

import { useState, type ReactNode } from 'react';
import { createParts } from '@ui-sdk/react/primitive';
import { Button } from '@publikit/ui';
import { cn } from '@publikit/utils';
import {
  createViewSelectionController,
  viewSelection,
  type ViewSelectionController,
} from './view-selection-primitive';

const parts = createParts(viewSelection, { root: 'div' });

export function ViewSelectionScope({
  selectedIds,
  onSelectionChange,
  order,
  children,
}: {
  selectedIds: readonly string[];
  onSelectionChange: (ids: string[]) => void;
  order: readonly string[];
  children: (selection: ViewSelectionController) => ReactNode;
}) {
  const [controller] = useState(createViewSelectionController);
  return (
    // Passes the parent's height on to the view inside. Not `contents`: an
    // element without a box counts as hidden, and agents could not reach the view.
    <parts.Root
      className="h-full min-h-0 min-w-0"
      value={[...selectedIds]}
      onValueChange={(next) => onSelectionChange([...next])}
      order={[...order]}
      controller={controller}
    >
      {children(controller)}
    </parts.Root>
  );
}

export interface ViewSelectionBarProps {
  count: number;
  label: string;
  clearLabel: string;
  onClear: () => void;
  actions?: ReactNode;
  className?: string;
}

export function ViewSelectionBar({
  count, label, clearLabel, onClear, actions, className,
}: ViewSelectionBarProps) {
  if (count === 0) return null;
  return (
    <div
      data-slot="view-selection-bar"
      className={cn(
        'flex items-center gap-3 border-b border-border bg-primary/5 px-4 py-2 text-sm',
        className,
      )}
    >
      <span role="status" className="font-medium">{label}</span>
      <Button type="button" variant="ghost" size="compact" onClick={onClear}>
        {clearLabel}
      </Button>
      {actions ? <div className="ms-auto flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}
