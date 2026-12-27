import { resolveAdapterType } from '@videojs/react';

/** The video.js adapters `PlayerMedia` has an engine for. */
const ENGINES = [
  'video', 'audio', 'hls', 'dash', 'mux', 'cloudflare',
  'youtube', 'vimeo', 'wistia', 'twitch', 'tiktok', 'spotify',
] as const;

export type PlayerAdapter = (typeof ENGINES)[number] | 'file' | 'unsupported';

/** Only unclassified URLs fall back to files. A known service needs its own engine. */
export function playerAdapter(src: string): PlayerAdapter {
  const type = resolveAdapterType(src);
  if (!type) return /^data:audio\//i.test(src) ? 'audio' : 'file';
  return ENGINES.find((engine) => engine === type) ?? 'unsupported';
}
