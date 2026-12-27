import { createContext, type ComponentType } from 'react';
import type { PlayerAdapter } from './playerAdapter';

export type MediaEngine = ComponentType<{
  src: string;
  muted?: boolean;
  playsInline?: boolean;
  className?: string;
}>;

export type MediaEngines = Partial<Record<
  Exclude<PlayerAdapter, 'audio' | 'video' | 'file' | 'unsupported'>,
  MediaEngine
>>;

/** Supply only the Video.js components installed by the host. Keep the map stable. */
export const MediaEnginesContext = createContext<MediaEngines>({});
