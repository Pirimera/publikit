import { useState, type ReactNode } from 'react';
import { MediaStage, type MediaStageItem, type ResolveMediaImage } from '@publikit/media';
import { defineDemo, placeholderImage } from '../../kit';
import { CLIP } from './clip';

function photos(count: number): MediaStageItem[] {
  return Array.from({ length: count }, (_, index) => {
    const src = placeholderImage(960, 540, `Photo ${index + 1}`, 200 + index * 40);
    return { id: `photo-${index + 1}`, type: 'image', url: src, thumbnail: src };
  });
}

const POSTER = placeholderImage(960, 540, 'Video poster', 20);

const MIXED: MediaStageItem[] = [
  ...photos(2),
  { id: 'clip', type: 'video', url: CLIP, thumbnail: POSTER, duration: '00:04' },
  { id: 'interview', type: 'audio', duration: '21:40' },
  { id: 'report', type: 'document' },
];

function Frame({ children }: { children: ReactNode }) {
  return <div className="max-w-xl">{children}</div>;
}

function Gallery() {
  return (
    <Frame>
      <MediaStage mediaItems={photos(5)} alt="Harbour tunnel opening" />
    </Frame>
  );
}

function DetailChrome() {
  const [clicked, setClicked] = useState<string | null>(null);
  return (
    <Frame>
      <MediaStage
        mediaItems={photos(6)}
        alt="Night market"
        showTypeBadge={false}
        showCarouselDots={false}
        showThumbnailStrip
        showMediaCounter
        onMediaClick={(item, index) => setClicked(`${item.id} (index ${index})`)}
      />
      <p className="mt-2 text-xs text-muted-foreground" aria-live="polite">
        {clicked ? `onMediaClick: ${clicked}` : 'Click the picture to fire onMediaClick'}
      </p>
    </Frame>
  );
}

function Single() {
  return (
    <div className="grid max-w-3xl grid-cols-1 gap-4 sm:grid-cols-2">
      <MediaStage mediaItems={photos(1)} alt="One photo" />
      <MediaStage mediaItems={[{ id: 'audio', type: 'audio', duration: '21:40' }]} alt="Interview" />
      <MediaStage mediaItems={[{ id: 'audio-plain', type: 'audio', duration: '03:05' }]} alt="Voice memo" showAudioVisualization={false} showDuration={false} />
      <MediaStage mediaItems={[{ id: 'doc', type: 'document' }]} alt="Annual report" />
    </div>
  );
}

function Mixed() {
  return (
    <Frame>
      <MediaStage mediaItems={MIXED} alt="Story media" contentType="news" compactControls muted showThumbnailStrip />
    </Frame>
  );
}

const resolveImage: ResolveMediaImage = (_src, preset) => ({
  src: placeholderImage(preset === 'thumbnail' ? 128 : 960, preset === 'thumbnail' ? 128 : 540, preset, preset === 'thumbnail' ? 300 : 150),
});

function ResolverAndClassNames() {
  return (
    <Frame>
      <MediaStage
        mediaItems={photos(3)}
        resolveImage={resolveImage}
        mediaClassName="aspect-[21/9] rounded-none"
        showThumbnailStrip
        showMediaCount={false}
        mediaLabel="Gallery picture"
      />
    </Frame>
  );
}

function Composed() {
  return (
    <Frame>
      <MediaStage.Root mediaItems={photos(4)} alt="Composed gallery">
        <MediaStage.Thumbnails />
        <MediaStage.Viewport>
          <MediaStage.Badge className="left-auto right-2" />
          <MediaStage.Counter className="bottom-auto top-2" />
        </MediaStage.Viewport>
      </MediaStage.Root>
    </Frame>
  );
}

function Empty() {
  return (
    <div className="text-sm text-muted-foreground">
      <MediaStage mediaItems={[]} />
      Nothing above: an empty `mediaItems` renders nothing.
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/media',
  title: 'Multi Media Preview',
  description:
    'The media stage of a card or detail panel: one item, or a carousel of several, with optional type badge, dots, counter and thumbnail strip. Parts are on `MediaStage.Root`, `.Viewport`, `.Badge`, `.Dots`, `.Counter`, `.Thumbnails`.',
  covers: ['MediaStage'],
  stories: [
    { name: 'Gallery', description: 'The default recipe: type badge with count, arrows on hover, dots. Moving the pointer sideways across the stage also pages.', render: Gallery },
    { name: 'Counter and thumbnail strip', description: 'The detail-panel configuration, with `onMediaClick`.', render: DetailChrome },
    { name: 'Single item', description: 'One image, audio with and without the visualisation and duration, and a document.', render: Single },
    { name: 'Mixed media', description: 'Choose the third thumbnail to play a silent clip. Moving to another slide stops playback.', render: Mixed },
    { name: 'Image resolver and class names', description: '`resolveImage` presets (`card` on the stage, `thumbnail` in the strip), `mediaClassName` and `mediaLabel`.', render: ResolverAndClassNames },
    { name: 'Composed from parts', description: 'Strip above the stage, badge and counter moved.', render: Composed },
    { name: 'Empty', render: Empty },
  ],
});
