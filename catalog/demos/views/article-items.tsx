import { FileText, Image as ImageIcon, Mic, Video } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarGroup, Badge, WorkItemCard, WorkItemCardStat, StretchedButton } from '@publikit/ui';
import type { ViewItemState } from '@publikit/views';
import { STATUS_LABELS, type Article, type ArticleStatus } from './sample-data';

const STATUS_VARIANT: Record<ArticleStatus, 'outline' | 'status' | 'default'> = {
  draft: 'outline',
  review: 'status',
  scheduled: 'status',
  published: 'default',
};

export function StatusBadge({ status }: { status: ArticleStatus }) {
  return <Badge variant={STATUS_VARIANT[status]}>{STATUS_LABELS[status]}</Badge>;
}

/**
 * The item a host hands to a view's `renderItem`: the title is the select
 * control (a `StretchedButton` over the whole row), and the row draws its own
 * surface and selected look; the view only lists it.
 */
export function ArticleRow({ item, state }: { item: Article; state: ViewItemState }) {
  return (
    <div
      className={`flex items-start justify-between gap-3 rounded-lg border bg-card p-4 transition-colors ${
        state.selected ? 'border-primary bg-primary/5 ring-2 ring-primary/20' : 'border-border'
      } ${state.onSelect ? 'hover:border-primary/50' : ''}`}
    >
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">
          {state.onSelect ? (
            <StretchedButton
              aria-pressed={state.selected}
              onClick={state.onSelect}
              className="block w-full truncate after:rounded-lg"
              {...state.controlProps}
            >
              {item.title}
            </StretchedButton>
          ) : (
            item.title
          )}
        </p>
        <p className="mt-1 truncate text-xs text-muted-foreground">
          {item.author} · {item.category} · {item.location}
        </p>
      </div>
      <StatusBadge status={item.status} />
    </div>
  );
}

/** A self-contained card for grids and boards: it paints its own selected look. */
export function ArticleCard({ item, state }: { item: Article; state: ViewItemState }) {
  return (
    <div
      className={`relative h-full rounded-lg border bg-card p-3 ${state.selected ? 'border-primary ring-2 ring-primary/20' : 'border-border'}`}
    >
      <p className="line-clamp-2 text-sm font-medium">
        {state.onSelect ? (
          <StretchedButton aria-pressed={state.selected} onClick={state.onSelect} className="after:rounded-lg" {...state.controlProps}>
            {item.title}
          </StretchedButton>
        ) : (
          item.title
        )}
      </p>
      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{item.summary}</p>
      <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="truncate">{item.author}</span>
        <StatusBadge status={item.status} />
      </div>
    </div>
  );
}

const TYPE_ICON = { text: FileText, document: FileText, image: ImageIcon, video: Video, audio: Mic } as const;

function initials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('');
}

/** An article as a board card: `WorkItemCard` with the type, category, word count and author filled in. */
export function ArticleWorkItemCard({ item, state }: { item: Article; state: ViewItemState }) {
  const TypeIcon = TYPE_ICON[item.type];
  return (
    <WorkItemCard
      {...state}
      title={item.title}
      meta={
        <>
          <TypeIcon className="h-3.5 w-3.5" aria-hidden />
          <span className="truncate">{item.category}</span>
        </>
      }
      stats={
        item.words > 0 ? (
          <WorkItemCardStat icon={FileText} label="Words">
            {item.words.toLocaleString('en')}
          </WorkItemCardStat>
        ) : null
      }
      people={
        <AvatarGroup ringClassName="ring-card">
          <Avatar className="size-6 text-[10px]">
            <AvatarFallback aria-label={item.author}>{initials(item.author)}</AvatarFallback>
          </Avatar>
        </AvatarGroup>
      }
    >
      <p className="line-clamp-2 text-xs text-muted-foreground">{item.summary}</p>
    </WorkItemCard>
  );
}
