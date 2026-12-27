import type { MediaStageItem } from './stage/MediaStage';
import type { ContentItem } from './types';

/** An explicit collection takes priority. Never promote a still to a playable URL. */
export function mediaItemsFor(item: ContentItem): MediaStageItem[] {
  const entries = Array.isArray(item.media) ? item.media : item.media ? [item.media] : [];
  const valid = entries.filter(entry => entry?.type);
  if (valid.length) return valid;

  const { id, type, url, thumbnail, duration, tracks, crossOrigin } = item;
  if (!thumbnail && type !== 'image' && type !== 'audio' && type !== 'video') return [];
  return [{ id, type, url, thumbnail, duration, tracks, crossOrigin }];
}

export function stillSource(item: MediaStageItem) {
  return item.thumbnail || (item.type === 'image' || item.type === 'graphic' || item.type === 'graphics' ? item.url : undefined);
}
