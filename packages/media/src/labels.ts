export interface DetailLabels {
  summary: string;
  content: string;
  noContent: string;
  mediaCount: (count: number) => string;
  contentType: (type: string) => string;
  create: string;
  edit: string;
  used: string;
  flag: string;
  save: string;
  delete: string;
  source: string;
}

export const DEFAULT_DETAIL_LABELS: DetailLabels = {
  summary: 'Summary',
  content: 'Content',
  noContent: 'No content available',
  mediaCount: (count) => (count === 1 ? '1 media item' : `${count} media items`),
  contentType: (type) => type.charAt(0).toUpperCase() + type.slice(1),
  create: 'Create',
  edit: 'Edit',
  used: 'Used',
  flag: 'Flag',
  save: 'Save',
  delete: 'Delete',
  source: 'Source',
};

export interface MediaBadgeLabels {
  images: string;
  videos: string;
  graphics: string;
  audio: string;
  documents: string;
  media: string;
  /** Accessible name of the icon on items that are text only. */
  textOnly: string;
  /** Accessible name of a media badge, e.g. `(Images, 3) => 'Images: 3'`. */
  badgeCount: (kind: string, count: number) => string;
  /** Video count badge on media cards. */
  videoCount: (count: number) => string;
}

export const DEFAULT_MEDIA_BADGE_LABELS: MediaBadgeLabels = {
  images: 'Images',
  videos: 'Videos',
  graphics: 'Graphics',
  audio: 'Audio',
  documents: 'Documents',
  media: 'Media',
  textOnly: 'Text only',
  badgeCount: (kind, count) => `${kind}: ${count}`,
  videoCount: (count) => (count === 1 ? '1 video' : `${count} videos`),
};

export interface VideoControlLabels {
  autoplayOn: string;
  autoplayOff: string;
  settings: string;
}

export const DEFAULT_VIDEO_CONTROL_LABELS: VideoControlLabels = {
  autoplayOn: 'Autoplay on',
  autoplayOff: 'Autoplay off',
  settings: 'Settings',
};
