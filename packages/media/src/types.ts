import type { ItemAction, ItemActionsOptions } from '@publikit/ui';

/** Kinds the package draws on its own: media players for `video` / `audio`, a picture for `image`. */
export type KnownContentType = 'video' | 'image' | 'audio' | 'text' | 'document';

/**
 * A content item's kind. Hosts add their own kinds (e.g. `news`) and give them an
 * icon and colours through `contentTypeChrome`; unknown kinds look like `document`.
 */
export type ContentType = KnownContentType | (string & {});

export interface MediaTextTrack {
  src: string;
  srcLang: string;
  label: string;
  kind?: 'captions' | 'subtitles';
  default?: boolean;
}

/** Native file playback. Cross-origin WebVTT needs CORS on both resources. */
export interface FilePlaybackOptions {
  tracks?: readonly MediaTextTrack[];
  crossOrigin?: 'anonymous' | 'use-credentials';
}

export interface MediaItem extends FilePlaybackOptions {
  id: string;
  type: ContentType;
  url: string;
  thumbnail?: string;
  duration?: string;
}

/** Core fields shared across content list/card views */
export interface ContentItemBase extends FilePlaybackOptions {
  id: string;
  name: string;
  type: ContentType;
  url?: string;
  thumbnail?: string;
  duration?: string;
  size: string;
  resolution?: string;
  createdAt: string;
  tags: string[];
}

/** Optional fields used by feed cards and rich media previews */
export interface ContentCardFields {
  media?: MediaItem | MediaItem[];
  location?: string;
  /** Who the item comes from (a publisher, agency, channel or feed), shown as a byline. */
  source?: {
    name: string;
    logo?: string;
  };
  title?: string;
  read?: boolean;
  pinned?: boolean;
  used?: boolean;
  flagged?: boolean;
  metadata?: Record<string, unknown>;
}

/**
 * Editorial card item. Layout views stay generic (`T extends { id: string }`).
 */
export interface ContentItem extends ContentItemBase, ContentCardFields {
  [key: string]: unknown;
}

export interface WithItemActionsProps<T = unknown> {
  actions?: ItemAction<T>[];
  /** How the item's actions are shown; overrides the item's own defaults. */
  actionsOptions?: ItemActionsOptions;
}
