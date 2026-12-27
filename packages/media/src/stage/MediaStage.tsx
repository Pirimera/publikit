import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { cn } from '@publikit/utils';
import { stillSource } from '../mediaItems';
import {
  BlurImage,
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselCounter,
  CarouselDots,
  CarouselNext,
  CarouselPrevious,
  createCarouselController,
  type CarouselController,
} from '@publikit/ui';
import { MediaItemSlot } from './MediaItemSlot';
import {
  mergeContentTypeChrome,
  resolveContentTypeVisual,
  type ContentTypeChromeInput,
  type ContentTypeVisual,
} from '../contentTypeChrome';
import type { ContentType, FilePlaybackOptions } from '../types';
import { resolveMediaBlurImage, type ResolveMediaImage } from '../resolveImage';
import type { VideoControlLabels } from '../labels';

export interface MediaStageItem extends FilePlaybackOptions {
  id?: string;
  type: ContentType;
  url?: string;
  thumbnail?: string;
  duration?: string;
}

export interface MediaStageRootProps {
  mediaItems: MediaStageItem[];
  alt?: string;
  contentType?: ContentType;
  muted?: boolean;
  compactControls?: boolean;
  autoplayNext?: boolean;
  onAutoplayNextChange?: (value: boolean) => void;
  className?: string;
  mediaClassName?: string;
  onMediaClick?: (item: MediaStageItem, index: number) => void;
  resolveImage?: ResolveMediaImage;
  videoLabels?: Partial<VideoControlLabels>;
  mediaLabel?: string;
  contentTypeChrome?: ContentTypeChromeInput;
  /** Slot chrome defaults used by the recipe and by {@link MediaStageBadge}. */
  showDuration?: boolean;
  showAudioVisualization?: boolean;
  children?: ReactNode;
}

/** Default recipe — boolean chrome flags select which compound parts to mount. */
export interface MediaStageProps extends Omit<MediaStageRootProps, 'children'> {
  showTypeBadge?: boolean;
  showMediaCount?: boolean;
  showCarouselDots?: boolean;
  showThumbnailStrip?: boolean;
  showMediaCounter?: boolean;
}

interface MediaStageContextValue {
  mediaItems: MediaStageItem[];
  mediaAlt: string;
  primaryType: ContentType;
  typeVisual: ContentTypeVisual;
  contentTypeChrome?: ContentTypeChromeInput;
  hasMultipleMedia: boolean;
  /** Current slide, from 0. */
  current: number;
  page: number;
  setPage: (page: number) => void;
  controller: CarouselController;
  resolveImage?: ResolveMediaImage;
  renderItem: (item: MediaStageItem, index: number) => ReactNode;
}

const MediaStageContext = createContext<MediaStageContextValue | null>(null);

function useMediaStage(): MediaStageContextValue {
  const ctx = useContext(MediaStageContext);
  if (!ctx) {
    throw new Error('MediaStage compound parts require MediaStage.Root');
  }
  return ctx;
}

export function MediaStageRoot({
  mediaItems,
  alt,
  contentType,
  muted,
  compactControls = false,
  autoplayNext,
  onAutoplayNextChange,
  className,
  mediaClassName,
  onMediaClick,
  resolveImage,
  videoLabels,
  mediaLabel = 'Media',
  contentTypeChrome: contentTypeChromeProp,
  showDuration = true,
  showAudioVisualization = true,
  children,
}: MediaStageRootProps) {
  const mediaAlt = alt ?? mediaLabel;
  const [requestedPage, setPage] = useState(1);
  const page = Math.max(1, Math.min(requestedPage, mediaItems.length));
  if (page !== requestedPage) setPage(page);
  const [controller] = useState(createCarouselController);

  const value = useMemo<MediaStageContextValue>(() => {
    const primaryType = contentType || mediaItems[0]?.type || 'document';
    const typeVisual = resolveContentTypeVisual(
      mergeContentTypeChrome(contentTypeChromeProp),
      primaryType,
    );
    const renderItem = (item: MediaStageItem, index: number) => (
      <MediaItemSlot
        key={item.id || index}
        item={item}
        index={index}
        active={index === page - 1}
        alt={mediaAlt}
        showAudioVisualization={showAudioVisualization}
        showDuration={showDuration}
        compactControls={compactControls}
        muted={muted ?? (compactControls && item.type === 'video')}
        autoplayNext={autoplayNext}
        onAutoplayNextChange={onAutoplayNextChange}
        mediaClassName={mediaClassName}
        onMediaClick={onMediaClick}
        resolveImage={resolveImage}
        videoLabels={videoLabels}
      />
    );

    return {
      mediaItems,
      mediaAlt,
      primaryType,
      typeVisual,
      contentTypeChrome: contentTypeChromeProp,
      hasMultipleMedia: mediaItems.length > 1,
      current: page - 1,
      page,
      setPage,
      controller,
      resolveImage,
      renderItem,
    };
  }, [
    mediaItems,
    mediaAlt,
    contentType,
    contentTypeChromeProp,
    page,
    controller,
    muted,
    compactControls,
    autoplayNext,
    onAutoplayNextChange,
    mediaClassName,
    onMediaClick,
    resolveImage,
    videoLabels,
    showDuration,
    showAudioVisualization,
  ]);

  if (mediaItems.length === 0) return null;

  return (
    <MediaStageContext.Provider value={value}>
      <div className={cn('space-y-3', className)} data-slot="media-stage">
        {children}
      </div>
    </MediaStageContext.Provider>
  );
}

/** Carousel, or one slot when there is a single item. Overlays (Badge, Dots, Counter) are children. */
export function MediaStageViewport({
  className,
  children,
}: {
  className?: string;
  children?: ReactNode;
}) {
  const {
    mediaItems,
    hasMultipleMedia,
    page,
    setPage,
    controller,
    renderItem,
    mediaAlt,
  } = useMediaStage();

  return (
    <div
      className={cn('relative group', className)}
      data-slot="media-stage-viewport"
    >
      {hasMultipleMedia ? (
        <Carousel
          aria-label={mediaAlt}
          className="w-full"
          page={page}
          onPageChange={setPage}
          controller={controller}
          hoverStep={mediaItems.every(item => item.type !== 'audio' && item.type !== 'video')}
        >
          <CarouselContent>
            {mediaItems.map((item, index) => (
              <CarouselItem key={item.id || index}>
                {renderItem(item, index)}
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious className="start-2 h-8 w-8 border-0 bg-background/40 opacity-0 backdrop-blur-sm group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100 data-[disabled]:hidden" />
          <CarouselNext className="end-2 h-8 w-8 border-0 bg-background/40 opacity-0 backdrop-blur-sm group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100 data-[disabled]:hidden" />
        </Carousel>
      ) : (
        renderItem(mediaItems[0], 0)
      )}
      {children}
    </div>
  );
}

export function MediaStageBadge({
  showCount = true,
  className,
}: {
  showCount?: boolean;
  className?: string;
}) {
  const { primaryType, typeVisual, mediaItems } = useMediaStage();
  const TypeIcon = typeVisual.icon;
  return (
    <div
      className={cn(
        'pointer-events-none absolute start-2 top-2 z-20 flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium',
        typeVisual.badge,
        className,
      )}
      data-slot="media-stage-badge"
    >
      <TypeIcon className="h-3 w-3" />
      {showCount
        && (primaryType === 'image' || primaryType === 'video')
        && mediaItems.length > 1 ? (
        <span>{mediaItems.length}</span>
      ) : null}
    </div>
  );
}

export function MediaStageDots({ className }: { className?: string }) {
  const { mediaItems, hasMultipleMedia, controller } = useMediaStage();
  if (!hasMultipleMedia) return null;
  return (
    <CarouselDots
      count={mediaItems.length}
      controller={controller}
      onClick={(e) => e.stopPropagation()}
      className={cn('absolute top-2 left-1/2 z-10 -translate-x-1/2', className)}
      data-slot="media-stage-dots"
    />
  );
}

/** Page count over the media. The readout is `CarouselCounter`; this only places it. */
export function MediaStageCounter({ className }: { className?: string }) {
  const { mediaItems, hasMultipleMedia, page } = useMediaStage();
  if (!hasMultipleMedia) return null;
  return (
    <CarouselCounter
      page={page}
      count={mediaItems.length}
      className={cn('absolute top-2 left-1/2 z-10 -translate-x-1/2', className)}
    />
  );
}

export function MediaStageThumbnails({ className }: { className?: string }) {
  const { mediaItems, hasMultipleMedia, current, setPage, mediaAlt, resolveImage, contentTypeChrome } =
    useMediaStage();
  if (!hasMultipleMedia) return null;
  const chrome = mergeContentTypeChrome(contentTypeChrome);
  return (
    <div
      className={cn('flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none]', className)}
      data-slot="media-stage-thumbnails"
    >
      {mediaItems.map((item, index) => {
        const Icon = resolveContentTypeVisual(chrome, item.type).icon;
        const src = stillSource(item);
        return (
          <button
            key={item.id || index}
            type="button"
            aria-current={index === current ? 'true' : undefined}
            aria-label={`${mediaAlt} ${index + 1}`}
            onClick={() => setPage(index + 1)}
            className={cn(
              'relative h-16 w-16 shrink-0 overflow-hidden rounded-md border-2 focus-visible:outline-offset-[-4px]',
              index === current
                ? 'border-primary ring-2 ring-primary/20'
                : 'border-transparent hover:border-border',
            )}
          >
            {!src ? (
              <div className="flex h-full w-full items-center justify-center bg-surface-2">
                <Icon className="h-6 w-6 text-muted-foreground" aria-hidden />
              </div>
            ) : (
              <BlurImage
                {...resolveMediaBlurImage({
                  src,
                  resolveImage,
                  preset: 'thumbnail',
                })}
                alt={`${mediaAlt} ${index + 1}`}
                className="h-full w-full object-cover"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Default recipe. Compose {@link MediaStage.Root} parts to drop boolean chrome. */
export function MediaStage({
  showTypeBadge = true,
  showMediaCount = true,
  showCarouselDots = true,
  showThumbnailStrip = false,
  showMediaCounter = false,
  ...rootProps
}: MediaStageProps) {
  return (
    <MediaStageRoot {...rootProps}>
      <MediaStageViewport>
        {showTypeBadge ? <MediaStageBadge showCount={showMediaCount} /> : null}
        {showCarouselDots && !showMediaCounter ? <MediaStageDots /> : null}
        {showMediaCounter ? <MediaStageCounter /> : null}
      </MediaStageViewport>
      {showThumbnailStrip ? <MediaStageThumbnails /> : null}
    </MediaStageRoot>
  );
}

MediaStage.Root = MediaStageRoot;
MediaStage.Viewport = MediaStageViewport;
MediaStage.Badge = MediaStageBadge;
MediaStage.Dots = MediaStageDots;
MediaStage.Counter = MediaStageCounter;
MediaStage.Thumbnails = MediaStageThumbnails;
