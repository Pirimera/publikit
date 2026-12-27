/**
 * @publikit/media — content items and their media: cards, a detail panel, a
 * media stage and Video.js players. Copy, dates and image resizing are
 * props.
 *
 * @packageDocumentation
 */

export { MediaCard } from './card/MediaCard';
export type {
  MediaCardProps,
  MediaCardRootProps,
  MediaCardVariant,
} from './card/MediaCard';

export { ContentDetail } from './detail/ContentDetail';
export type { ContentDetailProps, ContentDetailRootProps } from './detail/ContentDetail';
export { ContentActions } from './detail/ContentActions';
export type { ContentActionsProps } from './detail/ContentActions';
export { MediaStage } from './stage/MediaStage';
export type {
  MediaStageProps,
  MediaStageRootProps,
  MediaStageItem,
} from './stage/MediaStage';
export { MediaBadges } from './badges/MediaBadges';
export type { MediaBadgesProps } from './badges/MediaBadges';
export {
  DEFAULT_DETAIL_LABELS,
  DEFAULT_MEDIA_BADGE_LABELS,
  DEFAULT_VIDEO_CONTROL_LABELS,
} from './labels';
export type { DetailLabels, MediaBadgeLabels, VideoControlLabels } from './labels';

export { VideoPlayer } from './video-player/VideoPlayer';
export type { VideoPlayerProps } from './video-player/VideoPlayer';
export type { VideoPlayerControlsProps } from './video-player/VideoPlayerControls';
export { VideoThumbnail } from './video-player/VideoThumbnail';

export { resolveMediaBlurImage, DEFAULT_MEDIA_IMAGE_SIZES } from './resolveImage';
export type {
  ResolveMediaImage,
  ResolvedMediaImage,
  MediaImagePreset,
  ResolveMediaBlurImageInput,
  ResolvedMediaBlurImageProps,
} from './resolveImage';
export { extractMediaCounts, hasAnyMedia } from './mediaCounts';
export type { MediaCounts } from './mediaCounts';
export {
  DEFAULT_CONTENT_TYPE_CHROME,
  mergeContentTypeChrome,
  resolveContentTypeVisual,
} from './contentTypeChrome';
export type { ContentTypeChrome, ContentTypeChromeInput, ContentTypeVisual } from './contentTypeChrome';
export type {
  ContentCardFields,
  ContentItem,
  ContentItemBase,
  ContentType,
  KnownContentType,
  MediaItem,
  FilePlaybackOptions,
  MediaTextTrack,
  WithItemActionsProps,
} from './types';
