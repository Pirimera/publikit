import { useState } from 'react';
import { Film } from 'lucide-react';
import { VideoPlayer, VideoThumbnail } from '@publikit/media';
import { defineDemo, placeholderImage } from '../../kit';
import { CLIP } from './clip';

const POSTER = placeholderImage(960, 540, 'Video poster', 20);

const CAPTIONS = 'data:text/vtt;charset=utf-8,' + encodeURIComponent(
  'WEBVTT\n\n00:00:00.000 --> 00:00:04.000\nThe sun rises over the water.\n',
);

function Compact() {
  return (
    <div className="grid max-w-3xl grid-cols-1 gap-4 sm:grid-cols-2">
      <VideoPlayer src={CLIP} poster={POSTER} alt="Sunrise over water" muted playOnHover>
        <VideoPlayer.CompactControls />
      </VideoPlayer>
      <VideoPlayer src={CLIP} alt="Clip without a poster" muted={false} playOnHover>
        <VideoPlayer.CompactControls />
      </VideoPlayer>
    </div>
  );
}

function FullControls() {
  const [autoplay, setAutoplay] = useState(true);
  return (
    <div className="max-w-2xl space-y-2">
      <VideoPlayer src={CLIP} poster={POSTER} alt="Sunrise over water" muted={false}
        tracks={[{ src: CAPTIONS, srcLang: 'en', label: 'English' }]}
      >
        <VideoPlayer.Controls autoplay={autoplay} onAutoplayChange={setAutoplay} />
      </VideoPlayer>
      <p className="text-xs text-muted-foreground">Autoplay is {autoplay ? 'on' : 'off'}.</p>
    </div>
  );
}

function FullControlsWithoutAutoplay() {
  return (
    <div className="max-w-2xl">
      <VideoPlayer src={CLIP} poster={POSTER} alt="Sunrise over water" muted>
        <VideoPlayer.Controls />
      </VideoPlayer>
    </div>
  );
}

function Thumbnails() {
  return (
    <div className="grid max-w-3xl grid-cols-1 gap-4 sm:grid-cols-3">
      <figure className="space-y-2">
        <VideoThumbnail src={CLIP} seekTime={0} alt="First frame" className="aspect-video w-full rounded-lg" />
        <figcaption className="text-xs text-muted-foreground">First frame from the clip</figcaption>
      </figure>
      <figure className="space-y-2">
        <VideoThumbnail src="" alt="Sunrise over water" fallback={POSTER} className="aspect-video w-full rounded-lg" />
        <figcaption className="text-xs text-muted-foreground">`fallback` as an image URL</figcaption>
      </figure>
      <figure className="space-y-2">
        <VideoThumbnail
          src=""
          fallback={
            <div className="flex aspect-video w-full items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <Film className="h-8 w-8" aria-hidden />
            </div>
          }
        />
        <figcaption className="text-xs text-muted-foreground">`fallback` as a node</figcaption>
      </figure>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/media',
  title: 'Video Player',
  description:
    'One player. Compact or full controls are mounted as children. Play a silent clip and turn on English captions in the full controls example. The thumbnail is a still grabbed from a file, not a player.',
  covers: ['VideoPlayer', 'VideoThumbnail'],
  stories: [
    { name: 'Compact player', description: 'With a poster and without one. Controls appear on hover.', render: Compact },
    { name: 'Full controls', description: 'Play the clip and toggle English captions. The autoplay switch reports a preference to the host.', render: FullControls },
    { name: 'Full controls without the autoplay toggle', description: 'No `onAutoplayChange`.', render: FullControlsWithoutAutoplay },
    { name: 'Video thumbnail', description: 'Without a source it shows a fallback; with one it captures a frame.', render: Thumbnails },
  ],
});
