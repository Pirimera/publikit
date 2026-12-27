import type { ReactNode } from 'react';
import { cn } from '@publikit/utils';
import { ListRows, type GroupedRows } from './ListRows';
import type { BaseViewProps, ViewItemState } from './viewProps';
import {
  Checkbox,
  StretchedButton,
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
  ScrollArea,
} from '@publikit/ui';
import { Mail } from 'lucide-react';
import { DEFAULT_INBOX_LABELS, type InboxViewLabels } from './inboxLabels';

export interface InboxListProps<T extends { id: string }>
  extends Omit<BaseViewProps<T>, 'renderItem'>, GroupedRows<T> {
  /** Static contents. Put independent interactive controls in renderActions. */
  renderItem: (item: T) => ReactNode;
  getItemLabel: (item: T) => string;
  renderActions?: (item: T) => ReactNode;
  getItemTone?: (item: T) => { background?: string; accent?: string };
  labels?: Partial<InboxViewLabels>;
}

export interface InboxViewProps<T extends { id: string }> extends InboxListProps<T> {
  renderPreview: (item: T) => ReactNode;
}

function InboxRow({
  state, label, content, actions, tone, toggle, active,
}: {
  state: ViewItemState;
  label: string;
  content: ReactNode;
  actions?: ReactNode;
  tone?: { background?: string; accent?: string };
  toggle?: () => void;
  active: boolean;
}) {
  return (
    <div
      className={cn(
        'group relative flex min-w-0 items-center gap-2 border-b border-border px-4 py-3 motion-safe:transition-colors',
        active && 'hover:bg-muted/50',
        state.selected ? 'bg-primary/5' : tone?.background,
        state.checked && !state.selected && 'ring-1 ring-inset ring-primary/40',
      )}
    >
      <span aria-hidden className={cn(
        'pointer-events-none absolute inset-y-0 start-0 border-s-2',
        state.selected ? 'border-primary' : tone?.accent ?? 'border-transparent',
      )} />
      {active ? (
        <StretchedButton
          data-view-control=""
          aria-current={state.selected || undefined}
          aria-label={label}
          className="absolute inset-0"
          onClick={state.onSelect}
          {...state.controlProps}
        />
      ) : null}
      {toggle ? (
        <Checkbox
          className="relative z-10 shrink-0"
          aria-label={label}
          checked={state.checked}
          onCheckedChange={toggle}
          data-view-control={active ? undefined : ''}
          onKeyDown={active ? undefined : state.controlProps?.onKeyDown}
        />
      ) : null}
      <div className="min-w-0 flex-1">{content}</div>
      {actions ? <div className="relative z-10 shrink-0">{actions}</div> : null}
    </div>
  );
}

export function InboxList<T extends { id: string }>({
  renderItem, renderActions, getItemLabel, getItemTone, className,
  labels: labelsProp, syncSlot, emptyIcon, ...list
}: InboxListProps<T>) {
  const labels = { ...DEFAULT_INBOX_LABELS, ...labelsProp };
  return (
    <div className={cn('h-full min-h-0 w-full overflow-hidden', className)}>
      <ListRows
        {...list}
        pinSync
        labels={labels}
        groupLabel={labels.group}
        emptyIcon={emptyIcon ?? <Mail className="size-12 text-muted-foreground" />}
        syncSlot={syncSlot ? <div className="w-full min-w-0 bg-surface-1 px-4 pb-2 pt-3">{syncSlot}</div> : null}
      >
        {(item, state, toggle) => (
          <div
            data-view-item={item.id}
            data-slot="inbox-view-row"
            data-selected={state.selected ? '' : undefined}
            className="w-full min-w-0"
          >
            <InboxRow
              label={getItemLabel(item)}
              content={renderItem(item)}
              actions={renderActions?.(item)}
              tone={getItemTone?.(item)}
              active={!!list.onItemSelect}
              toggle={toggle}
              state={state}
            />
          </div>
        )}
      </ListRows>
    </div>
  );
}

export function InboxView<T extends { id: string }>({
  className,
  renderPreview,
  ...list
}: InboxViewProps<T>) {
  const labels = { ...DEFAULT_INBOX_LABELS, ...list.labels };
  const selectedItem = list.items.find((item) => item.id === list.selectedItemId);

  return (
    // The list and the preview are the landmarks; the host page already names the inbox.
    <div className={cn('flex h-full', className)} data-slot="inbox-view">
      <ResizablePanelGroup className="h-full">
        <ResizablePanel defaultSize={40} minSize={30}>
          <div
            className="h-full w-full overflow-hidden border-e border-border bg-surface-1"
            role="region"
            aria-label={labels.list}
            data-slot="inbox-view-list"
          >
            <InboxList {...list} />
          </div>
        </ResizablePanel>
        <ResizableHandle />
        <ResizablePanel defaultSize={60} minSize={40}>
          <div
            className="h-full w-full overflow-hidden bg-surface-1"
            role="region"
            aria-label={labels.preview}
            data-slot="inbox-view-preview"
          >
            {selectedItem ? (
              <ScrollArea key={selectedItem.id} className="h-full w-full">
                <div className="w-full min-w-0 border-s border-border bg-card p-6">
                  <div className="mx-auto w-full min-w-0 max-w-2xl">
                    <div className="w-full min-w-0 space-y-4 text-sm leading-relaxed">
                      {renderPreview(selectedItem)}
                    </div>
                  </div>
                </div>
              </ScrollArea>
            ) : (
              <div className="flex h-full items-center justify-center border-s border-border bg-surface-1">
                <div className="text-center">
                  <Mail className="mx-auto mb-4 h-12 w-12 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">{labels.selectToPreview}</p>
                </div>
              </div>
            )}
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}
