import type { ComponentType, ReactNode } from 'react';
import { cn } from '@publikit/utils';
import { StretchedButton, type ItemControlProps } from '../stretched-button';

export interface WorkItemCardProps {
  /** The card's name. With `onSelect` it becomes the button that covers the card. */
  title: ReactNode;
  /** Accessible name of the select button when `title` alone is not enough, e.g. "TASK-2: Fix login". */
  titleLabel?: string;
  /** Selected look, and `aria-pressed` on the select button. */
  selected?: boolean;
  /** Multi-select. Draws a ring when the card is checked and not the open one. */
  checked?: boolean;
  /** Selects the card. `@publikit/views` `ViewItemState` has the same shape, so `{...state}` from `renderItem` fits. */
  onSelect?: () => void;
  /** The view's extras for the select button (the board's keyboard move). */
  controlProps?: ItemControlProps;
  /** Before everything in the header, in the flow: a checkbox for bulk selection. Stays clickable over the select button. */
  select?: ReactNode;
  /** Header start: a type icon and a key, such as `TASK-2`. */
  meta?: ReactNode;
  /** Header end: a status or priority mark, points. */
  indicator?: ReactNode;
  /** Shown at the header end while the card is hovered or holds focus (keyboard users reach it after the title), in place of `indicator`: a quick-actions menu. Always shown beside `indicator` on touch screens, which cannot hover. */
  actions?: ReactNode;
  /** Between the title and the footer: tags, a cover, a description. Not shown when compact. */
  children?: ReactNode;
  /** Footer start: `WorkItemCardStat`s (due date, comments, subtasks). Not shown when compact. */
  stats?: ReactNode;
  /** Footer end, or row end when compact: the people on the card (`AvatarGroup`). */
  people?: ReactNode;
  /** `default`: a card with header, title and footer. `compact`: one row (select, meta, title, indicator, people) for lists. */
  density?: 'default' | 'compact';
  className?: string;
}

/**
 * A work-item card for a board column or a card grid, or a row when compact. The host fills
 * the slots; the card lays them out, draws the selected look and turns the
 * title into the card's select button. Pass `renderItem`'s state straight in:
 * `renderItem={(item, state) => <WorkItemCard {...state} title={item.title} />}`.
 * Controls in the slots (`select`, `actions`, links in `children`) sit above
 * the select button, so they never select the card.
 */
export function WorkItemCard({
  title,
  titleLabel,
  selected = false,
  onSelect,
  checked = false,
  controlProps,
  select,
  meta,
  indicator,
  actions,
  children,
  stats,
  people,
  density = 'default',
  className,
}: WorkItemCardProps) {
  const compact = density === 'compact';
  const titleNode = onSelect ? (
    <StretchedButton
      data-slot="work-item-card-control"
      aria-pressed={selected}
      aria-label={titleLabel}
      onClick={onSelect}
      className={cn('text-start', compact ? 'block w-full truncate after:rounded-md' : 'line-clamp-3 after:rounded-xl')}
      {...controlProps}
    >
      {title}
    </StretchedButton>
  ) : (
    title
  );
  const above = 'relative z-10';
  // Only the controls rise above the select button, so the text between them still selects the card.
  const controlsAbove = '[&_:is(a,button,input,[role=button])]:relative [&_:is(a,button,input,[role=button])]:z-10';

  if (compact) {
    return (
      <div
        data-slot="work-item-card"
        data-density="compact"
        data-selected={selected ? '' : undefined}
        data-checked={checked ? '' : undefined}
        className={cn(
          'group/work-item-card relative flex items-center gap-2 rounded-md px-3 py-2 transition-colors',
          onSelect && 'hover:bg-accent/50',
          selected && 'bg-accent',
          checked && !selected && 'ring-2 ring-primary/40',
          className,
        )}
      >
        {select ? <div className={cn(above, 'flex shrink-0')}>{select}</div> : null}
        {meta ? <div className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">{meta}</div> : null}
        <div className="min-w-0 flex-1 truncate text-sm">{titleNode}</div>
        {indicator ? <div className="flex shrink-0 items-center">{indicator}</div> : null}
        {people ? <div className={cn(above, 'flex shrink-0')}>{people}</div> : null}
      </div>
    );
  }

  const hasHeader = Boolean(select || meta || indicator || actions);
  const hasFooter = Boolean(stats || people);

  return (
    <div
      data-slot="work-item-card"
      data-density="default"
      data-selected={selected ? '' : undefined}
      data-checked={checked ? '' : undefined}
      className={cn(
        'group/work-item-card relative rounded-xl border bg-card p-3.5 shadow-sm transition-all',
        onSelect && 'hover:border-primary/40 hover:shadow-md',
        selected ? 'border-primary ring-1 ring-primary/20' : 'border-border/50',
        checked && !selected && 'ring-2 ring-primary/40',
        className,
      )}
    >
      {hasHeader ? (
        <div className="mb-2 flex min-h-5 items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {select ? <div className={cn(above, 'flex shrink-0')}>{select}</div> : null}
            {meta ? (
              <div className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-muted-foreground">{meta}</div>
            ) : null}
          </div>
          {indicator || actions ? (
            <div className="relative flex shrink-0 items-center">
              {indicator ? (
                <div
                  className={cn(
                    'flex items-center transition-opacity',
                    actions &&
                      'group-hover/work-item-card:opacity-0 group-focus-within/work-item-card:opacity-0 group-has-[[data-open]]/work-item-card:opacity-0 [@media(hover:none)]:opacity-100!',
                  )}
                >
                  {indicator}
                </div>
              ) : null}
              {actions ? (
                <div
                  data-slot="work-item-card-actions"
                  className={cn(
                    above,
                    'absolute -top-1.5 end-0 rounded-md border border-border/60 bg-card opacity-0 shadow-sm transition-opacity',
                    'group-hover/work-item-card:opacity-100 group-focus-within/work-item-card:opacity-100 has-[[data-open]]:opacity-100',
                    '[@media(hover:none)]:static [@media(hover:none)]:-my-1.5 [@media(hover:none)]:border-transparent [@media(hover:none)]:opacity-100 [@media(hover:none)]:shadow-none',
                  )}
                >
                  {actions}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      <div className={cn('text-sm font-medium leading-snug text-foreground', (children || hasFooter) && 'mb-3')}>
        {titleNode}
      </div>

      {children ? <div className={cn(controlsAbove, hasFooter && 'mb-3')}>{children}</div> : null}

      {hasFooter ? (
        <div className="flex items-center justify-between gap-2 border-t border-border/30 pt-2.5">
          <div className={cn(controlsAbove, 'flex min-w-0 flex-wrap items-center gap-3 text-muted-foreground')}>{stats}</div>
          {people ? <div className={cn(above, 'flex shrink-0 items-center')}>{people}</div> : null}
        </div>
      ) : null}
    </div>
  );
}

export interface WorkItemCardStatProps {
  /** A Lucide icon or any component that takes `className`. */
  icon?: ComponentType<{ className?: string }>;
  /** What the value counts, for screen readers ("Comments"); the icon alone says it visually. */
  label?: string;
  /** The value: a count, a date. */
  children: ReactNode;
  /** Colour for a state, e.g. `text-destructive` when overdue. */
  className?: string;
}

/** Icon and value in a `WorkItemCard` footer: a due date, a comment or subtask count. */
export function WorkItemCardStat({ icon: Icon, label, children, className }: WorkItemCardStatProps) {
  return (
    <span data-slot="work-item-card-stat" className={cn('flex items-center gap-1 text-[11px] font-medium', className)}>
      {Icon ? (
        <span aria-hidden className="flex shrink-0">
          <Icon className="h-3.5 w-3.5" />
        </span>
      ) : null}
      {label ? <span className="sr-only">{label}: </span> : null}
      <span>{children}</span>
    </span>
  );
}
