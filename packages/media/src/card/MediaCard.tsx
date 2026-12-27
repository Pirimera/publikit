import { mediaItemsFor } from '../mediaItems';
import {
  createContext,
  useContext,
  useMemo,
  type ReactNode,
} from 'react';
import { cn, pseudoRandom } from '@publikit/utils';
import { Clock, HardDrive, Image as ImageIcon, MapPin, Monitor, Play, Video } from 'lucide-react';
import { Badge, BlurImage, ItemActions, LiveTimestamp, StretchedButton, type ItemControlProps } from '@publikit/ui';
import type { ContentItem, WithItemActionsProps } from '../types';
import { MediaStage, type MediaStageItem } from '../stage/MediaStage';
import { DEFAULT_MEDIA_BADGE_LABELS, type MediaBadgeLabels, type VideoControlLabels } from '../labels';
import { VideoThumbnail } from '../video-player/VideoThumbnail';
import { resolveMediaBlurImage, type ResolveMediaImage } from '../resolveImage';
import {
  mergeContentTypeChrome,
  resolveContentTypeVisual,
  type ContentTypeChromeInput,
} from '../contentTypeChrome';

/**
 * `full`: the item's media plays in the card, with byline, title, tags and inline actions.
 * `tile`: a still poster with file size and resolution, for dense grids, rows and boards.
 */
export type MediaCardVariant = 'full' | 'tile';

export interface MediaCardRootProps extends WithItemActionsProps<ContentItem> {
  item: ContentItem;
  variant?: MediaCardVariant;
  selected?: boolean;
  checked?: boolean;
  /** Selects the card: the title becomes a button. A view's `ViewItemState` has the same shape, so `{...state}` fits. */
  onSelect?: () => void;
  controlProps?: ItemControlProps;
  /**
   * Literal `border-*` and `bg-*` classes for the item's state (read, flagged…).
   * They are applied as written so Tailwind emits them; selection overrides the border.
   */
  toneClassName?: string;
  moreActionsLabel?: string;
  formatRelative?: (date: Date) => string;
  formatAbsolute?: (date: Date) => string;
  resolveImage?: ResolveMediaImage;
  videoLabels?: Partial<VideoControlLabels>;
  mediaLabels?: Partial<MediaBadgeLabels>;
  contentTypeChrome?: ContentTypeChromeInput;
  className?: string;
  children?: ReactNode;
}

export interface MediaCardProps extends Omit<MediaCardRootProps, 'children'> {
  /** Drawn over the card, e.g. a summary shown on hover. */
  overlay?: ReactNode;
  /** Host badges shown before the tags (e.g. AI metadata). */
  badges?: ReactNode;
  /** Tags already shown by `badges`. */
  excludeTags?: readonly string[];
}

interface MediaCardContextValue {
  item: ContentItem;
  variant: MediaCardVariant;
  mediaItems: MediaStageItem[];
  hasMultipleMedia: boolean;
  selected: boolean;
  onSelect?: () => void;
  controlProps?: ItemControlProps;
  moreActionsLabel: string;
  actions: MediaCardRootProps['actions'];
  actionsOptions: MediaCardRootProps['actionsOptions'];
  formatRelative?: (date: Date) => string;
  formatAbsolute?: (date: Date) => string;
  resolveImage?: ResolveMediaImage;
  videoLabels?: Partial<VideoControlLabels>;
  mediaLabels: MediaBadgeLabels;
  contentTypeChrome?: ContentTypeChromeInput;
}

const MediaCardContext = createContext<MediaCardContextValue | null>(null);

function useMediaCard(): MediaCardContextValue {
  const ctx = useContext(MediaCardContext);
  if (!ctx) {
    throw new Error('MediaCard compound parts require MediaCard.Root');
  }
  return ctx;
}

function splitToneClasses(toneClassName: string | undefined) {
  const classes = (toneClassName ?? '').split(' ').filter(Boolean);
  return {
    border: classes.filter((cls) => cls.startsWith('border-')).join(' '),
    background: classes.filter((cls) => cls.startsWith('bg-')).join(' '),
  };
}

export function MediaCardRoot({
  item,
  variant = 'full',
  selected = false,
  checked = false,
  onSelect,
  controlProps,
  toneClassName,
  moreActionsLabel = 'More actions',
  actions = [],
  actionsOptions,
  formatRelative,
  formatAbsolute,
  resolveImage,
  videoLabels,
  mediaLabels: mediaLabelsProp,
  contentTypeChrome,
  className,
  children,
}: MediaCardRootProps) {
  const mediaItems = useMemo(() => mediaItemsFor(item), [item]);
  const mediaLabels = useMemo(
    () => (mediaLabelsProp ? { ...DEFAULT_MEDIA_BADGE_LABELS, ...mediaLabelsProp } : DEFAULT_MEDIA_BADGE_LABELS),
    [mediaLabelsProp],
  );
  const tone = splitToneClasses(toneClassName);

  const value = useMemo<MediaCardContextValue>(
    () => ({
      item,
      variant,
      mediaItems,
      hasMultipleMedia: mediaItems.length > 1,
      selected,
      onSelect,
      controlProps,
      moreActionsLabel,
      actions,
      actionsOptions,
      formatRelative,
      formatAbsolute,
      resolveImage,
      videoLabels,
      mediaLabels,
      contentTypeChrome,
    }),
    [
      item,
      variant,
      mediaItems,
      selected,
      onSelect,
      controlProps,
      moreActionsLabel,
      actions,
      actionsOptions,
      formatRelative,
      formatAbsolute,
      resolveImage,
      videoLabels,
      mediaLabels,
      contentTypeChrome,
    ],
  );

  return (
    <MediaCardContext.Provider value={value}>
      <div
        className={cn(
          'group relative overflow-hidden rounded-xl border bg-card transition-all duration-200 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5',
          variant === 'full' && 'flex h-full flex-col',
          selected ? 'border-primary ring-2 ring-primary/20' : tone.border || 'border-border',
          checked && !selected && 'ring-2 ring-primary/40',
          tone.background,
          className,
        )}
        data-slot="media-card"
        data-variant={variant}
        data-selected={selected ? '' : undefined}
        data-checked={checked ? '' : undefined}
      >
        {children}
      </div>
    </MediaCardContext.Provider>
  );
}

/** The item's media, playable: images, video and audio in a carousel. */
export function MediaCardMedia({ className }: { className?: string }) {
  const { item, mediaItems, resolveImage, videoLabels, mediaLabels, contentTypeChrome } = useMediaCard();
  return (
    <MediaStage
      className={className}
      mediaItems={mediaItems}
      alt={item.name}
      contentType={item.type}
      showTypeBadge
      showMediaCount
      showDuration
      showAudioVisualization
      compactControls
      resolveImage={resolveImage}
      videoLabels={videoLabels}
      mediaLabel={mediaLabels.media}
      contentTypeChrome={contentTypeChrome}
    />
  );
}

/** A still of the item: its thumbnail, a video frame, or audio bars, with type, video count and duration badges. */
export function MediaCardPoster({ className, children }: { className?: string; children?: ReactNode }) {
  const { item, mediaItems: media, resolveImage, mediaLabels, contentTypeChrome } = useMediaCard();
  const typeVisual = resolveContentTypeVisual(mergeContentTypeChrome(contentTypeChrome), item.type);
  const TypeIcon = typeVisual.icon;
  const videos = media.filter((entry) => entry.type === 'video');
  const poster = (item.thumbnail !== '/placeholder.svg' && item.thumbnail) || videos[0]?.thumbnail;
  const hasNoImage = !poster || poster === '/placeholder.svg';
  const playable = media.some(entry => entry.url && (entry.type === 'video' || entry.type === 'audio'));
  const imageClassName = 'h-full w-full object-cover transition-transform duration-300 group-hover:scale-105';

  return (
    <div className={cn('relative aspect-video overflow-hidden bg-surface-1', className)} data-slot="media-card-poster">
      {item.type === 'audio' ? (
        <div className="flex h-full items-center justify-center bg-gradient-to-br from-purple-500/10 to-purple-600/5">
          <div className="flex items-end gap-1">
            {Array.from({ length: 12 }, (_, i) => (
              <div
                key={i}
                className="w-1 rounded-full bg-purple-500/60 dark:bg-purple-400/60"
                style={{ height: `${pseudoRandom(i) * 40 + 10}px` }}
              />
            ))}
          </div>
        </div>
      ) : videos.length > 0 && hasNoImage ? (
        <VideoThumbnail
          src={videos[0].url || ''}
          alt={item.name}
          className={imageClassName}
          seekTime={1}
          fallback={
            <div className="flex h-full items-center justify-center bg-gradient-to-br from-blue-500/10 to-blue-600/5">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-500/20">
                <Video className="h-8 w-8 text-blue-600 dark:text-blue-400" aria-hidden />
              </div>
            </div>
          }
        />
      ) : (
        <BlurImage
          {...resolveMediaBlurImage({ src: poster, resolveImage, preset: 'card', widths: [200, 400, 600] })}
          alt={item.name}
          className={imageClassName}
          fallback={
            videos.length > 0 ? (
              <Video className="h-8 w-8 text-muted-foreground/40" aria-hidden />
            ) : (
              <ImageIcon className="h-8 w-8 text-muted-foreground/40" aria-hidden />
            )
          }
        />
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100" />

      {playable ? (
        <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity group-hover:opacity-100">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/90 text-primary-foreground shadow-lg">
            <Play className="ms-0.5 h-5 w-5" aria-hidden />
          </div>
        </div>
      ) : null}

      <div className="absolute start-2 top-2 rounded-md bg-background/90 shadow-sm backdrop-blur-sm">
        <div className={cn('flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium', typeVisual.badge)}>
          <TypeIcon className="h-3 w-3" aria-hidden />
          {(item.type === 'image' || item.type === 'video') && media.length > 1 ? <span>{media.length}</span> : null}
        </div>
      </div>

      {/* Sits on the image, so a fixed fill and white text whatever the theme. */}
      {videos.length > 0 ? (
        <div className="absolute bottom-2 start-2 flex items-center gap-1 rounded bg-blue-800 px-1.5 py-0.5 text-xs font-medium text-white backdrop-blur-sm">
          <Video className="h-3 w-3" aria-hidden />
          {mediaLabels.videoCount(videos.length)}
        </div>
      ) : null}

      {item.duration ? (
        <div className="absolute bottom-2 end-2 flex items-center gap-1 rounded bg-background/80 px-1.5 py-0.5 text-xs font-medium text-foreground backdrop-blur-sm">
          <Clock className="h-3 w-3" aria-hidden />
          {item.duration}
        </div>
      ) : null}

      {children}
    </div>
  );
}

/**
 * Text under the media. In `full` it is the select button's hit area, so the
 * media controls above it stay usable; a `tile` is selected as a whole.
 */
export function MediaCardBody({ className, children }: { className?: string; children?: ReactNode }) {
  const { variant, onSelect } = useMediaCard();
  return (
    <div
      className={cn(
        variant === 'full' ? 'relative flex-1' : 'p-3',
        variant === 'full' && onSelect && 'transition-colors hover:bg-muted/30',
        className,
      )}
      data-slot="media-card-body"
    >
      {children}
    </div>
  );
}

/** When, where and from whom: timestamp, location and the source's logo. */
export function MediaCardMeta({ className }: { className?: string }) {
  const { item, formatRelative, formatAbsolute } = useMediaCard();
  return (
    <div className={cn('px-4 pb-2 pt-3', className)} data-slot="media-card-meta">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2 text-xs text-muted-foreground">
          <LiveTimestamp
            date={new Date(item.createdAt)}
            showIcon
            formatRelative={formatRelative}
            formatAbsolute={formatAbsolute}
            className="relative z-10 truncate"
          />
          {item.location ? (
            <>
              <span className="text-border" aria-hidden>•</span>
              <MapPin className="h-3 w-3 shrink-0" aria-hidden />
              <span className="truncate">{item.location}</span>
            </>
          ) : null}
        </div>
        {item.source ? (
          <div className="flex shrink-0 items-center gap-1.5">
            {item.source.logo ? (
              <img
                src={item.source.logo}
                alt={item.source.name}
                className="h-7 w-7 rounded-full border border-border bg-muted object-contain"
              />
            ) : (
              <div
                className="flex h-7 w-7 items-center justify-center rounded-full border border-border bg-muted"
                role="img"
                aria-label={item.source.name}
              >
                <span className="text-xs font-medium" aria-hidden>
                  {item.source.name.charAt(0).toUpperCase()}
                </span>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** File size and resolution; in `full` also the duration of a single clip (a `tile` shows it on the poster). */
export function MediaCardTechMeta({ className }: { className?: string }) {
  const { item, variant, hasMultipleMedia } = useMediaCard();
  const duration = variant === 'full' && !hasMultipleMedia ? item.duration : undefined;
  if (!item.size && !item.resolution && !duration) return null;
  return (
    <div
      className={cn(
        'flex items-center gap-3 text-xs text-muted-foreground',
        variant === 'full' ? 'px-4 pb-2' : 'mt-1',
        className,
      )}
      data-slot="media-card-tech-meta"
    >
      {item.size ? (
        <span className="flex items-center gap-1">
          <HardDrive className="h-3 w-3" aria-hidden />
          {item.size}
        </span>
      ) : null}
      {item.resolution ? (
        <span className="flex items-center gap-1">
          <Monitor className="h-3 w-3" aria-hidden />
          {item.resolution}
        </span>
      ) : null}
      {duration ? (
        <span className="flex items-center gap-1">
          <Clock className="h-3 w-3" aria-hidden />
          {duration}
        </span>
      ) : null}
    </div>
  );
}

/** The title; with `onSelect` it is the button that selects the card. */
export function MediaCardTitle({ className }: { className?: string }) {
  const { item, variant, selected, onSelect, controlProps } = useMediaCard();
  const title = item.title || item.name;
  if (!title) return null;
  return (
    <h3
      className={cn(
        'text-sm text-foreground',
        variant === 'full' ? 'line-clamp-2 px-4 pb-2 font-semibold' : 'truncate font-medium',
        className,
      )}
      data-slot="media-card-title"
    >
      {onSelect ? (
        <StretchedButton
          aria-pressed={selected}
          onClick={onSelect}
          {...controlProps}
          className={cn('text-start', variant === 'tile' ? 'block w-full truncate after:rounded-xl' : 'line-clamp-2')}
          data-slot="media-card-control"
        >
          {title}
        </StretchedButton>
      ) : (
        title
      )}
    </h3>
  );
}

/** Tags, after the host's `children` badges; `exclude` drops tags those badges already show. */
export function MediaCardTags({
  className,
  max,
  exclude = [],
  children,
}: {
  className?: string;
  max?: number;
  exclude?: readonly string[];
  children?: ReactNode;
}) {
  const { item, variant } = useMediaCard();
  const tags = item.tags.filter((tag) => !exclude.includes(tag)).slice(0, max);
  if (!tags.length && !children) return null;
  return (
    <div
      className={cn('flex flex-wrap gap-1.5', variant === 'full' ? 'px-4 pb-3' : 'mt-2', className)}
      data-slot="media-card-tags"
    >
      {children}
      {tags.map((tag) => (
        <Badge key={tag} variant="outline" className="text-xs font-normal">
          {tag}
        </Badge>
      ))}
    </div>
  );
}

/** The item's actions: a row under a `full` card, a menu on a `tile`'s poster (mount it inside `Poster`). */
export function MediaCardActions({ className }: { className?: string }) {
  const { item, variant, actions = [], actionsOptions, moreActionsLabel } = useMediaCard();
  if (!actions.length) return null;
  return (
    <div
      className={cn(variant === 'full' ? 'mt-auto px-4 pb-4' : 'absolute end-2 top-2 z-10', className)}
      data-slot="media-card-actions"
    >
      <ItemActions
        item={item}
        actions={actions}
        labels={{ more: moreActionsLabel }}
        displayMode={variant === 'full' ? 'inline' : 'dropdown'}
        showOnHover
        size={variant === 'full' ? 'md' : 'sm'}
        {...actionsOptions}
      />
    </div>
  );
}

/** A content item's card. Compose {@link MediaCard.Root} and its parts for other layouts. */
export function MediaCard({ overlay, badges, excludeTags, ...rootProps }: MediaCardProps) {
  if (rootProps.variant === 'tile') {
    return (
      <MediaCardRoot {...rootProps}>
        {overlay}
        <MediaCardPoster>
          <MediaCardActions />
        </MediaCardPoster>
        <MediaCardBody>
          <MediaCardTitle />
          <MediaCardTechMeta />
          <MediaCardTags max={2} exclude={excludeTags}>
            {badges}
          </MediaCardTags>
        </MediaCardBody>
      </MediaCardRoot>
    );
  }
  return (
    <MediaCardRoot {...rootProps}>
      {overlay}
      <MediaCardMedia />
      <MediaCardBody>
        <MediaCardMeta />
        <MediaCardTechMeta />
        <MediaCardTitle />
        <MediaCardTags exclude={excludeTags}>{badges}</MediaCardTags>
      </MediaCardBody>
      <MediaCardActions />
    </MediaCardRoot>
  );
}

MediaCard.Root = MediaCardRoot;
MediaCard.Media = MediaCardMedia;
MediaCard.Poster = MediaCardPoster;
MediaCard.Body = MediaCardBody;
MediaCard.Meta = MediaCardMeta;
MediaCard.TechMeta = MediaCardTechMeta;
MediaCard.Title = MediaCardTitle;
MediaCard.Tags = MediaCardTags;
MediaCard.Actions = MediaCardActions;
