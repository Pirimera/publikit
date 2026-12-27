import { useEffect, type ReactNode } from 'react';
import { Container, Gesture, Hotkey, Poster, StatusAnnouncer, useContainer } from '@videojs/react';
import { I18nProvider } from '@videojs/react/i18n';
import { usePlayer, VideoPlayer } from '@videojs/react/video';
import { PlayerMedia, type PlayerMediaProps } from './PlayerMedia';

/** Same shortcut set as the packaged video skin. Active only while this player is focused. */
function PlayerHotkeys() {
  return (
    <>
      <Hotkey keys="Space" action="togglePaused" />
      <Hotkey keys="k" action="togglePaused" />
      <Hotkey keys="m" action="toggleMuted" />
      <Hotkey keys="ArrowRight" action="seekStep" />
      <Hotkey keys="ArrowLeft" action="seekStep" />
      <Hotkey keys="l" action="seekStep" />
      <Hotkey keys="j" action="seekStep" />
      <Hotkey keys="ArrowUp" action="volumeStep" />
      <Hotkey keys="ArrowDown" action="volumeStep" />
      <Hotkey keys="0-9" action="seekToPercent" />
      <Hotkey keys="Home" action="seekToPercent" value={0} />
      <Hotkey keys="End" action="seekToPercent" value={100} />
      <Hotkey keys=">" action="speedUp" />
      <Hotkey keys="<" action="speedDown" />
      <Hotkey keys="f" action="toggleFullscreen" />
      <Hotkey keys="c" action="toggleSubtitles" />
      <Hotkey keys="i" action="togglePictureInPicture" />
    </>
  );
}

/** Mouse toggles playback; touch toggles controls; double-tap seeks or goes fullscreen. */
function PlayerGestures() {
  return (
    <>
      <Gesture type="tap" action="togglePaused" pointer="mouse" region="center" />
      <Gesture type="tap" action="toggleControls" pointer="touch" />
      <Gesture type="doubletap" action="seekStep" region="left" />
      <Gesture type="doubletap" action="toggleFullscreen" region="center" />
      <Gesture type="doubletap" action="seekStep" region="right" />
    </>
  );
}

/** Starts playback while the pointer is over the container and pauses when it leaves. */
function HoverPlayback() {
  const play = usePlayer((state) => state.play);
  const pause = usePlayer((state) => state.pause);
  const container = useContainer();

  useEffect(() => {
    if (!container) return;
    let preview = false;
    const start = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const file = container.querySelector('video, audio');
      if (file instanceof HTMLMediaElement && !file.paused) return;
      preview = true;
      void Promise.resolve(play()).catch(() => undefined);
    };
    const stop = (event: PointerEvent) => {
      if (!preview || event.pointerType !== 'mouse') return;
      preview = false;
      void Promise.resolve(pause()).catch(() => undefined);
    };
    container.addEventListener('pointerenter', start);
    container.addEventListener('pointerleave', stop);
    return () => {
      container.removeEventListener('pointerenter', start);
      container.removeEventListener('pointerleave', stop);
    };
  }, [container, play, pause]);

  return null;
}

export interface VideoFrameProps extends PlayerMediaProps {
  poster?: string;
  alt: string;
  /** Card preview: play while hovered, pause on leave. */
  playOnHover?: boolean;
  children?: ReactNode;
}

/**
 * Player, media engine, poster, gestures, hotkeys, and the status announcer.
 * The black letterbox behind the video is theme-independent on purpose.
 */
export function VideoFrame({ poster, alt, playOnHover = false, children, ...media }: VideoFrameProps) {
  return (
    <I18nProvider>
      <VideoPlayer poster={poster || null}>
        <Container aria-label={alt} className="@container/player group relative h-full w-full aspect-video bg-black rounded-lg overflow-hidden">
          <PlayerMedia {...media} />
          {poster ? (
            <Poster.Root className="absolute inset-0 pointer-events-none opacity-0 transition-opacity data-visible:opacity-100">
              <Poster.Image alt={alt} className="h-full w-full object-cover" />
            </Poster.Root>
          ) : null}
          {playOnHover ? <HoverPlayback /> : null}
          <PlayerGestures />
          <PlayerHotkeys />
          <StatusAnnouncer className="absolute w-px h-px p-0 -m-px overflow-hidden whitespace-nowrap border-0 [clip:rect(0,0,0,0)]" />
          {children}
        </Container>
      </VideoPlayer>
    </I18nProvider>
  );
}
