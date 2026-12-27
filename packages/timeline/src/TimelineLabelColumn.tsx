import type { KeyboardEvent, ReactNode } from 'react';
import { cn } from '@publikit/utils';
import type { TimelineRowLayout } from './layout';
import type {
  TimelineClassNames,
  TimelineLabels,
  TimelineRow,
  TimelineRowLabelContext,
} from './types';

export interface TimelineLabelColumnProps {
  rowsById: Map<string, TimelineRow>;
  visibleLayouts: TimelineRowLayout[];
  totalHeight: number;
  labels: TimelineLabels;
  labelWidth: number;
  headerHeight: number;
  drawable: boolean;
  creatingRowId: string | null;
  createHintId: string;
  collapsedGroupIds: ReadonlySet<string>;
  onToggleGroup: (groupId: string) => void;
  onRowClick?: (rowId: string) => void;
  renderRowLabel?: (row: TimelineRow, context: TimelineRowLabelContext) => ReactNode;
  classNames?: TimelineClassNames;
  onStartCreate: (rowId: string) => void;
  onCommitCreate: () => void;
  onCreateKeyDown: (event: KeyboardEvent<HTMLElement>, rowId: string) => void;
  onCancelCreate: () => void;
}

function rowAccessibleName(row: TimelineRow): string | undefined {
  if (row.name) return row.name;
  return typeof row.label === 'string' ? row.label : undefined;
}

function GroupChevron({ expanded }: { expanded: boolean }) {
  return (
    <span
      className={cn(
        'inline-block shrink-0 text-[10px] text-muted-foreground transition-transform',
        expanded && 'rotate-90',
      )}
      aria-hidden
    >
      ▶
    </span>
  );
}

function RowLabel({
  row,
  creating,
  collapsed,
  renderRowLabel,
}: {
  row: TimelineRow;
  creating: boolean;
  collapsed?: boolean;
  renderRowLabel?: (row: TimelineRow, context: TimelineRowLabelContext) => ReactNode;
}) {
  if (renderRowLabel) {
    return <>{renderRowLabel(row, { creating, collapsed })}</>;
  }
  return <span className="min-w-0 truncate">{row.label}</span>;
}

function LabelRowContent({
  row,
  layout,
  drawable,
  creatingRowId,
  labels,
  createHintId,
  collapsedGroupIds,
  onToggleGroup,
  onRowClick,
  renderRowLabel,
  classNames,
  onStartCreate,
  onCommitCreate,
  onCreateKeyDown,
  onCancelCreate,
}: {
  row: TimelineRow;
  layout: TimelineRowLayout;
  drawable: boolean;
  creatingRowId: string | null;
  labels: TimelineLabels;
  createHintId: string;
  collapsedGroupIds: ReadonlySet<string>;
  onToggleGroup: (groupId: string) => void;
  onRowClick?: (rowId: string) => void;
  renderRowLabel?: (row: TimelineRow, context: TimelineRowLabelContext) => ReactNode;
  classNames?: TimelineClassNames;
  onStartCreate: (rowId: string) => void;
  onCommitCreate: () => void;
  onCreateKeyDown: (event: KeyboardEvent<HTMLElement>, rowId: string) => void;
  onCancelCreate: () => void;
}): ReactNode {
  const rowClassName = cn(
    'absolute inset-x-0 px-2 flex items-center gap-1 border-b border-border/60 text-sm',
    row.kind === 'group' && 'bg-muted/40 font-medium text-muted-foreground',
    classNames?.labelRow,
  );

  if (row.kind === 'group') {
    const collapsible = row.collapsible !== false;
    const collapsed = collapsedGroupIds.has(row.id);
    const name = rowAccessibleName(row);
    if (!collapsible) {
      return (
        <div
          key={row.id}
          data-timeline-row={row.id}
          className={cn(rowClassName, 'px-3')}
          style={{ top: layout.top, height: layout.height }}
        >
          <RowLabel row={row} creating={false} collapsed={collapsed} renderRowLabel={renderRowLabel} />
        </div>
      );
    }
    const actionLabel = collapsed ? labels.expandGroup : labels.collapseGroup;
    const ariaLabel = actionLabel
      ? (name ? `${actionLabel}: ${name}` : actionLabel)
      : undefined;
    return (
      <button
        key={row.id}
        type="button"
        data-timeline-row={row.id}
        className={cn(
          rowClassName,
          'w-full px-3 text-start outline-none hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
        )}
        style={{ top: layout.top, height: layout.height }}
        aria-expanded={!collapsed}
        aria-label={ariaLabel}
        onClick={() => onToggleGroup(row.id)}
      >
        <GroupChevron expanded={!collapsed} />
        <RowLabel row={row} creating={false} collapsed={collapsed} renderRowLabel={renderRowLabel} />
      </button>
    );
  }

  const creating = creatingRowId === row.id;
  const name = rowAccessibleName(row);
  const createAria = labels.createSpan
    ? (name ? `${labels.createSpan}: ${name}` : labels.createSpan)
    : undefined;

  const labelNode = (
    <RowLabel
      row={row}
      creating={creating}
      renderRowLabel={renderRowLabel}
    />
  );

  return (
    <div
      key={row.id}
      data-timeline-row={row.id}
      className={cn(rowClassName, creating && 'bg-primary/10')}
      style={{ top: layout.top, height: layout.height }}
    >
      {onRowClick ? (
        <button
          type="button"
          className={cn(
            'min-w-0 flex-1 truncate text-start outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring rounded-sm px-1',
            classNames?.labelRowButton,
          )}
          onClick={() => onRowClick(row.id)}
        >
          {labelNode}
        </button>
      ) : (
        <div className="min-w-0 flex-1 truncate px-1">{labelNode}</div>
      )}
      {drawable ? (
        <button
          type="button"
          className={cn(
            'size-6 shrink-0 rounded-md border border-transparent text-xs text-muted-foreground outline-none hover:border-border hover:bg-muted/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring',
            creating && 'border-primary/40 bg-primary/15 text-primary',
            classNames?.labelRowButton,
          )}
          aria-label={createAria}
          aria-pressed={creating}
          aria-describedby={labels.createSpanHint ? createHintId : undefined}
          onClick={() => (creating ? onCommitCreate() : onStartCreate(row.id))}
          onKeyDown={(event) => onCreateKeyDown(event, row.id)}
          onBlur={() => {
            if (creating) onCancelCreate();
          }}
        >
          {creating ? '✓' : '+'}
        </button>
      ) : null}
    </div>
  );
}

export function TimelineLabelColumn({
  rowsById,
  visibleLayouts,
  totalHeight,
  labels,
  labelWidth,
  headerHeight,
  drawable,
  creatingRowId,
  createHintId,
  collapsedGroupIds,
  onToggleGroup,
  onRowClick,
  renderRowLabel,
  classNames,
  onStartCreate,
  onCommitCreate,
  onCreateKeyDown,
  onCancelCreate,
}: TimelineLabelColumnProps) {
  return (
    <div
      className={cn(
        'shrink-0 border-e border-border bg-background sticky start-0 z-20',
        classNames?.labelColumn,
      )}
      style={{ width: labelWidth }}
    >
      <div
        className={cn(
          'border-b border-border px-3 text-xs font-medium text-muted-foreground flex items-center sticky top-0 bg-background z-10',
          classNames?.labelHeader,
        )}
        style={{ height: headerHeight }}
      >
        {labels.columnHeader}
      </div>
      <div className="relative" style={{ height: totalHeight }}>
        {visibleLayouts.map((layout) => {
          const row = rowsById.get(layout.rowId);
          if (!row) return null;
          return (
            <LabelRowContent
              key={row.id}
              row={row}
              layout={layout}
              drawable={drawable}
              creatingRowId={creatingRowId}
              labels={labels}
              createHintId={createHintId}
              collapsedGroupIds={collapsedGroupIds}
              onToggleGroup={onToggleGroup}
              onRowClick={onRowClick}
              renderRowLabel={renderRowLabel}
              classNames={classNames}
              onStartCreate={onStartCreate}
              onCommitCreate={onCommitCreate}
              onCreateKeyDown={onCreateKeyDown}
              onCancelCreate={onCancelCreate}
            />
          );
        })}
      </div>
      {labels.createSpanHint ? (
        <span id={createHintId} className="sr-only">
          {labels.createSpanHint}
        </span>
      ) : null}
    </div>
  );
}
