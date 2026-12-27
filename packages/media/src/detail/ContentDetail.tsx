import { mediaItemsFor } from '../mediaItems';
import {
  createContext,
  useContext,
  useMemo,
  type ReactNode,
} from 'react';
import { type ContentItem } from '../types';
import { Badge, Separator, LiveTimestamp } from '@publikit/ui';
import {
  MapPin,
  Calendar,
  FileStack,
  Tag,
  Building2,
  FileText,
} from 'lucide-react';
import { cn, getLocalizedText } from '@publikit/utils';
import { DEFAULT_DETAIL_LABELS, type DetailLabels, type VideoControlLabels } from '../labels';
import type { ResolveMediaImage } from '../resolveImage';
import {
  mergeContentTypeChrome,
  resolveContentTypeVisual,
  type ContentTypeChromeInput,
  type ContentTypeVisual,
} from '../contentTypeChrome';
import { ContentActions, type ContentActionsProps } from './ContentActions';
import { MediaStage, type MediaStageItem } from '../stage/MediaStage';

const CALENDAR_ICON_SLOTS = { icon: Calendar };

export interface ContentDetailRootProps extends Omit<ContentActionsProps, 'className'> {
  item: ContentItem;
  body?: Record<string, unknown> | string;
  summary?: Record<string, string> | string;
  contentFormat?: 'tiptap' | 'text';
  renderRichBody?: (body: Record<string, unknown>) => ReactNode;
  customMetadata?: Array<{ label: string; value: string | number }>;
  className?: string;
  children?: ReactNode;
  labels?: Partial<DetailLabels>;
  formatRelative?: (date: Date) => string;
  formatAbsolute?: (date: Date) => string;
  resolveImage?: ResolveMediaImage;
  videoLabels?: Partial<VideoControlLabels>;
  contentTypeChrome?: ContentTypeChromeInput;
}

/** Default recipe props — same surface as {@link ContentDetailRootProps} without `children`. */
export type ContentDetailProps = Omit<ContentDetailRootProps, 'children'>;

interface ContentDetailContextValue {
  item: ContentItem;
  labels: DetailLabels;
  typeVisual: ContentTypeVisual;
  mediaItems: MediaStageItem[];
  bodyContent: Record<string, unknown> | string;
  summaryText: string;
  contentFormat: 'tiptap' | 'text';
  hasBody: boolean;
  hasSummary: boolean;
  finalExternalUrl?: string;
  customMetadata?: Array<{ label: string; value: string | number }>;
  renderRichBody?: (body: Record<string, unknown>) => ReactNode;
  formatRelative?: (date: Date) => string;
  formatAbsolute?: (date: Date) => string;
  resolveImage?: ResolveMediaImage;
  videoLabels?: Partial<VideoControlLabels>;
  contentTypeChromeProp?: ContentTypeChromeInput;
  actions: Omit<ContentActionsProps, 'className' | 'labels' | 'externalUrl'>;
}

const ContentDetailContext = createContext<ContentDetailContextValue | null>(null);

function useContentDetailContext(): ContentDetailContextValue {
  const ctx = useContext(ContentDetailContext);
  if (!ctx) {
    throw new Error('ContentDetail compound parts require ContentDetail.Root');
  }
  return ctx;
}

function TypeBadges({
  item,
  labels,
  visual,
}: {
  item: ContentItem;
  labels: DetailLabels;
  visual: ContentTypeVisual;
}) {
  const TypeIcon = visual.icon;

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <Badge variant="outline" className={cn('flex items-center gap-1.5', visual.outline)}>
        <TypeIcon className="h-3 w-3" />
        {labels.contentType(item.type)}
      </Badge>
      {item.source?.name ? (
        <Badge variant="status" className="flex max-w-full items-center gap-1.5">
          <Building2 className="h-3 w-3" />
          <span className="truncate">{item.source.name}</span>
        </Badge>
      ) : null}
    </div>
  );
}

function ContentSection({
  title,
  content,
  format = 'text',
  renderRichBody,
}: {
  title: string;
  content: Record<string, unknown> | string;
  format?: 'tiptap' | 'text';
  renderRichBody?: (body: Record<string, unknown>) => ReactNode;
}) {
  if (!content) return null;

  if (format === 'tiptap') {
    if (!renderRichBody || typeof content === 'string') return null;
    return (
      <div className="space-y-2">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          {title}
        </h3>
        {renderRichBody(content)}
      </div>
    );
  }

  const textContent = typeof content === 'string' ? content : '';
  if (!textContent) return null;

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h3>
      <div className="prose prose-sm dark:prose-invert max-w-none">
        {textContent.split('\n\n').map((paragraph, index) => (
          <p key={index} className="mb-4 text-sm leading-relaxed text-foreground/90">
            {paragraph}
          </p>
        ))}
      </div>
    </div>
  );
}

export function ContentDetailRoot({
  item,
  onCreate,
  onEdit,
  onFlag,
  onMarkUsed,
  onBookmark,
  onDelete,
  extraActions,
  externalUrl,
  body,
  summary,
  contentFormat = 'text',
  renderRichBody,
  customMetadata,
  className,
  children,
  labels: labelsProp,
  formatRelative,
  formatAbsolute,
  resolveImage,
  videoLabels,
  contentTypeChrome: contentTypeChromeProp,
}: ContentDetailRootProps) {
  const value = useMemo<ContentDetailContextValue>(() => {
    const labels = labelsProp ? { ...DEFAULT_DETAIL_LABELS, ...labelsProp } : DEFAULT_DETAIL_LABELS;
    const contentTypeChrome = mergeContentTypeChrome(contentTypeChromeProp);
    const typeVisual = resolveContentTypeVisual(contentTypeChrome, item.type);
    const mediaItems = mediaItemsFor(item);
    const bodyContent =
      contentFormat === 'tiptap'
        ? (body ?? '')
        : body
          ? getLocalizedText(body as Record<string, string>)
          : '';
    const summaryText = summary ? getLocalizedText(summary) : '';
    const hasBody =
      contentFormat === 'tiptap'
        ? !!body
        : !!(bodyContent && typeof bodyContent === 'string' && bodyContent.length > 0);
    const itemMetadata = item.metadata as { externalUrl?: string } | undefined;

    return {
      item,
      labels,
      typeVisual,
      mediaItems,
      bodyContent,
      summaryText,
      contentFormat,
      hasBody,
      hasSummary: !!summaryText,
      finalExternalUrl: externalUrl || itemMetadata?.externalUrl,
      customMetadata,
      renderRichBody,
      formatRelative,
      formatAbsolute,
      resolveImage,
      videoLabels,
      contentTypeChromeProp,
      actions: {
        onCreate,
              onEdit,
        onFlag,
        onMarkUsed,
        onBookmark,
        onDelete,
        extraActions,
      },
    };
  }, [
    item,
    labelsProp,
    contentTypeChromeProp,
    body,
    summary,
    contentFormat,
    renderRichBody,
    customMetadata,
    externalUrl,
    formatRelative,
    formatAbsolute,
    resolveImage,
    videoLabels,
    onCreate,
      onEdit,
    onFlag,
    onMarkUsed,
    onBookmark,
    onDelete,
    extraActions,
  ]);

  return (
    <ContentDetailContext.Provider value={value}>
      <div className={cn('relative space-y-6', className)} data-slot="content-detail">
        {children}
      </div>
    </ContentDetailContext.Provider>
  );
}

export function ContentDetailActions({ className }: { className?: string }) {
  const { labels, actions, finalExternalUrl } = useContentDetailContext();
  return (
    <ContentActions
      {...actions}
      labels={labels}
      externalUrl={finalExternalUrl}
      className={className}
    />
  );
}

/** Title + type/source badges. Place {@link ContentDetailActions} above when matching the default recipe. */
export function ContentDetailHeader({ className }: { className?: string }) {
  const { item, labels, typeVisual } = useContentDetailContext();
  return (
    <div className={cn('min-w-0 flex-1', className)} data-slot="content-detail-header">
      <h1 className="text-xl font-semibold leading-tight">{item.title || item.name}</h1>
      <TypeBadges item={item} labels={labels} visual={typeVisual} />
    </div>
  );
}

export function ContentDetailMeta({ className }: { className?: string }) {
  const { item, mediaItems, labels, formatRelative, formatAbsolute } = useContentDetailContext();
  return (
    <div
      className={cn('flex flex-wrap items-center gap-4 text-sm text-muted-foreground', className)}
      data-slot="content-detail-meta"
    >
      {item.location ? (
        <div className="flex items-center gap-1.5">
          <MapPin className="h-4 w-4" aria-hidden />
          <span>{item.location}</span>
        </div>
      ) : null}
      {item.createdAt ? (
        <LiveTimestamp
          date={new Date(item.createdAt)}
          showIcon
          iconSize="md"
          slots={CALENDAR_ICON_SLOTS}
          className="flex items-center gap-1.5"
          formatRelative={formatRelative}
          formatAbsolute={formatAbsolute}
        />
      ) : null}
      {mediaItems.length > 0 ? (
        <div className="flex items-center gap-1.5">
          <FileStack className="h-4 w-4" />
          <span>{labels.mediaCount(mediaItems.length)}</span>
        </div>
      ) : null}
    </div>
  );
}

export function ContentDetailTags({ className }: { className?: string }) {
  const { item } = useContentDetailContext();
  if (!item.tags?.length) return null;
  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)} data-slot="content-detail-tags">
      <Tag className="h-4 w-4 text-muted-foreground" />
      {item.tags.map((tag) => (
        <Badge key={tag} variant="status" className="text-xs">
          {tag}
        </Badge>
      ))}
    </div>
  );
}

export function ContentDetailMedia({ className }: { className?: string }) {
  const {
    item,
    mediaItems,
    resolveImage,
    videoLabels,
    contentTypeChromeProp,
  } = useContentDetailContext();
  return (
    <MediaStage
      className={className}
      mediaItems={mediaItems}
      alt={item.title || item.name}
      showTypeBadge={false}
      showCarouselDots={false}
      showThumbnailStrip
      showMediaCounter
      resolveImage={resolveImage}
      videoLabels={videoLabels}
      contentTypeChrome={contentTypeChromeProp}
    />
  );
}

export function ContentDetailBody({ className }: { className?: string }) {
  const {
    labels,
    summaryText,
    bodyContent,
    contentFormat,
    renderRichBody,
    hasBody,
    hasSummary,
  } = useContentDetailContext();

  return (
    <div className={cn('space-y-6', className)} data-slot="content-detail-body">
      <ContentSection title={labels.summary} content={summaryText} format="text" />
      {bodyContent ? (
        <ContentSection
          title={labels.content}
          content={bodyContent}
          format={contentFormat}
          renderRichBody={renderRichBody}
        />
      ) : null}
      {!hasBody && !hasSummary ? (
        <div className="py-8 text-center text-muted-foreground">
          <FileText className="mx-auto mb-2 h-8 w-8 opacity-50" />
          <p className="text-sm">{labels.noContent}</p>
        </div>
      ) : null}
    </div>
  );
}

export function ContentDetailCustomMetadata({ className }: { className?: string }) {
  const { customMetadata } = useContentDetailContext();
  if (!customMetadata?.length) return null;
  return (
    <>
      <Separator />
      <div
        className={cn('space-y-2 text-xs text-muted-foreground', className)}
        data-slot="content-detail-metadata"
      >
        {customMetadata.map((meta, index) => (
          <div key={index} className="flex items-center justify-between">
            <span>{meta.label}</span>
            <code className="rounded bg-surface-2 px-1.5 py-0.5 text-[10px]">{meta.value}</code>
          </div>
        ))}
      </div>
    </>
  );
}

/** Default detail recipe. Compose {@link ContentDetail.Root} parts for custom order/slots. */
export function ContentDetail(props: ContentDetailProps) {
  const { className, ...rootProps } = props;
  return (
    <ContentDetailRoot {...rootProps} className={className}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <ContentDetailActions />
          <ContentDetailHeader />
        </div>
      </div>
      <ContentDetailMeta />
      <ContentDetailTags />
      <Separator />
      <ContentDetailMedia />
      <ContentDetailBody />
      <ContentDetailCustomMetadata />
    </ContentDetailRoot>
  );
}

ContentDetail.Root = ContentDetailRoot;
ContentDetail.Actions = ContentDetailActions;
ContentDetail.Header = ContentDetailHeader;
ContentDetail.Meta = ContentDetailMeta;
ContentDetail.Tags = ContentDetailTags;
ContentDetail.Media = ContentDetailMedia;
ContentDetail.Body = ContentDetailBody;
ContentDetail.CustomMetadata = ContentDetailCustomMetadata;
