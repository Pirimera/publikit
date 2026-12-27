import type { MediaItem } from './types';

/** How many attachments of each kind an item has. */
export interface MediaCounts {
  images: number;
  videos: number;
  graphics: number;
  audio: number;
  documents: number;
}

/**
 * Counts an item's `media` (one item or a list) by kind. Untyped media count as
 * images; `graphic(s)`, `pdf` and `file` map to graphics and documents.
 */
export function extractMediaCounts(item: { media?: Pick<MediaItem, 'type'> | Pick<MediaItem, 'type'>[] }): MediaCounts {
  const counts: MediaCounts = { images: 0, videos: 0, graphics: 0, audio: 0, documents: 0 };
  const media = item.media === undefined ? [] : Array.isArray(item.media) ? item.media : [item.media];
  for (const { type } of media) {
    if (type === 'video') counts.videos++;
    else if (type === 'graphic' || type === 'graphics') counts.graphics++;
    else if (type === 'audio') counts.audio++;
    else if (type === 'document' || type === 'pdf' || type === 'file') counts.documents++;
    else counts.images++;
  }
  return counts;
}

/** Whether the counts include any media. */
export function hasAnyMedia(counts: MediaCounts): boolean {
  return counts.images > 0 || counts.videos > 0 || counts.graphics > 0 || counts.audio > 0 || counts.documents > 0;
}
