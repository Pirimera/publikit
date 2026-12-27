import { Audio } from '@videojs/react/audio';
import { Video } from '@videojs/react/video';
import type { FilePlaybackOptions } from '../types';
import type { MediaEngine } from './engines';
import type { PlayerAdapter } from './playerAdapter';

export interface PlayerMediaProps extends FilePlaybackOptions {
  src: string;
  muted: boolean;
  adapter: PlayerAdapter;
  engine?: MediaEngine;
}

const mediaClassName = 'absolute inset-0 h-full w-full';

export function PlayerMedia({ src, muted, adapter, engine: Engine, tracks, crossOrigin }: PlayerMediaProps) {
  if (Engine) {
    if (adapter === 'wistia') return <Engine src={src} muted={muted} className={mediaClassName} />;
    if (adapter === 'hls' || adapter === 'dash' || adapter === 'mux') {
      return <Engine src={src} muted={muted} playsInline className={mediaClassName} />;
    }
    return (
      <div className={mediaClassName}>
        <Engine src={src} {...(adapter === 'spotify' ? {} : { muted })} />
      </div>
    );
  }

  const captions = tracks?.map(({ kind = 'captions', ...track }) => (
    <track key={JSON.stringify([kind, track.srcLang, track.src])} kind={kind} {...track} />
  ));
  const props = { crossOrigin, preload: 'none', muted, className: mediaClassName, src } as const;
  return adapter === 'audio'
    ? <Audio {...props}>{captions}</Audio>
    : <Video {...props} playsInline>{captions}</Video>;
}
