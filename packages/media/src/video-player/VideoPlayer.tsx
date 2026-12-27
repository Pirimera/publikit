import type { FilePlaybackOptions } from '../types';
import { MediaEnginesContext } from './engines';
import { playerAdapter } from './playerAdapter';
import { Suspense, useContext, type ReactNode } from 'react';
import { Pause, Play, Video, Volume2, VolumeX } from 'lucide-react';
import { MuteButton, PlayButton, Time, TimeSlider } from '@videojs/react';
import { VideoFrame } from './PlayerBehaviors';
import { VideoPlayerControls } from './VideoPlayerControls';

/**
 * Compact bar. Playback starts on hover when the root sets `playOnHover`;
 * touch and keyboard users can also reach the controls.
 * White/black here are media scrims over video frames — intentionally theme-independent.
 */
function VideoPlayerCompactControls() {
  return (
    <div className="absolute inset-0 flex flex-col justify-end pointer-events-none">
      <div className="absolute inset-x-0 bottom-0">
        <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/70 to-transparent pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity duration-200" />

        <div className="relative z-10 flex flex-col">
          <div className="flex items-center justify-between px-2 pb-1">
            <div className="flex items-center gap-0.5">
              <PlayButton
                className="!opacity-100 pointer-events-auto w-6 h-6 flex items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors"
                render={(props, state) => (
                  <button {...props}>
                    {state.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  </button>
                )}
              />

              <MuteButton
                className="pointer-events-auto w-6 h-6 flex items-center justify-center rounded-full text-white hover:bg-white/10 transition-colors opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity duration-200"
                render={(props, state) => (
                  <button {...props}>
                    {state.muted || state.volumeLevel === 'off' ? (
                      <VolumeX className="w-3.5 h-3.5" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              />
            </div>

            <Time.Value
              type="remaining"
              negativeSign=""
              className="text-white text-[10px] font-medium tabular-nums opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity duration-200"
            />
          </div>

          {/* Media time scrubbers stay left-to-right in every locale. */}
          <TimeSlider.Root dir="ltr" className="group/slider pointer-events-auto relative mx-1.5 flex h-6 cursor-pointer touch-none select-none items-end opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity duration-200">
            <TimeSlider.Track className="relative h-1 w-full bg-white/30 group-hover/slider:h-1.5 transition-all overflow-hidden">
              <TimeSlider.Fill className="absolute h-full w-[var(--media-slider-fill)] bg-primary" />
              <TimeSlider.Buffer className="absolute h-full w-[var(--media-slider-buffer)] bg-white/40" />
            </TimeSlider.Track>
            <TimeSlider.Thumb className="absolute top-1/2 left-[var(--media-slider-fill)] -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-primary opacity-0 group-hover/slider:opacity-100 transition-opacity" />
          </TimeSlider.Root>
        </div>
      </div>
    </div>
  );
}

/** A video with no playable source: its poster when there is one, else a video glyph. Not a player. */
function VideoPlaceholder({ thumbnail, alt }: { thumbnail?: string; alt: string }) {
  return (
    <div
      role="img"
      aria-label={alt}
      className="relative flex h-full w-full aspect-video items-center justify-center overflow-hidden rounded-lg bg-muted"
      data-slot="video-placeholder"
    >
      {thumbnail ? (
        <img src={thumbnail} alt="" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <Video className="h-8 w-8 text-muted-foreground" aria-hidden />
      )}
    </div>
  );
}

export interface VideoPlayerProps extends FilePlaybackOptions {
  /** Use an audio element for file URLs without an extension. */
  kind?: 'video' | 'audio';
  /** Empty: no player, a still placeholder instead. */
  src: string;
  poster?: string;
  alt: string;
  muted: boolean;
  /** Play while the pointer is over the player, pause when it leaves. */
  playOnHover?: boolean;
  children?: ReactNode;
}

/**
 * One player. Mount {@link VideoPlayer.CompactControls} or {@link VideoPlayer.Controls}
 * as children. The engine, poster, gestures and hotkeys stay inside the root.
 */
export function VideoPlayer({ src, poster, alt, kind, ...props }: VideoPlayerProps) {
  const engines = useContext(MediaEnginesContext);
  const fallback = <VideoPlaceholder thumbnail={poster} alt={alt} />;
  if (!src.trim()) return fallback;
  const detected = playerAdapter(src);
  const adapter = detected === 'file' && kind === 'audio' ? 'audio' : detected;
  if (adapter === 'unsupported') return fallback;
  const native = adapter === 'video' || adapter === 'file' || adapter === 'audio';
  const engine = native ? undefined : engines[adapter];
  if (!native && !engine) return fallback;
  return (
    <Suspense fallback={fallback}>
      <VideoFrame key={src} src={src} poster={poster} alt={alt} adapter={adapter} engine={engine} {...props} />
    </Suspense>
  );
}

VideoPlayer.CompactControls = VideoPlayerCompactControls;
VideoPlayer.Controls = VideoPlayerControls;
