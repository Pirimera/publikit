import { ImageOff } from 'lucide-react';
import { BlurImage } from '@publikit/ui';
import { defineDemo, placeholderImage } from '../../kit';

function Basic() {
  return (
    <div className="h-40 w-64 overflow-hidden rounded-lg">
      <BlurImage src={placeholderImage(640, 400, 'Cover')} alt="Article cover" />
    </div>
  );
}

function WithPlaceholder() {
  return (
    <div className="h-40 w-64 overflow-hidden rounded-lg">
      <BlurImage
        src={placeholderImage(640, 400, 'Full image', 200)}
        lqipSrc={placeholderImage(16, 10, '', 200)}
        alt="Harbour at dusk"
      />
    </div>
  );
}

function Fallbacks() {
  const fallback = <ImageOff className="h-6 w-6 text-muted-foreground" aria-label="No image" />;
  return (
    <div className="flex flex-wrap gap-4">
      <figure className="space-y-1">
        <BlurImage alt="Missing source" fallback={fallback} className="h-32 w-48 rounded-lg" />
        <figcaption className="text-xs text-muted-foreground">No src, with fallback</figcaption>
      </figure>
      <figure className="space-y-1">
        <BlurImage alt="Missing source" fallback={fallback} showFallbackBg={false} className="h-32 w-48 rounded-lg border border-border" />
        <figcaption className="text-xs text-muted-foreground">showFallbackBg off</figcaption>
      </figure>
      <figure className="space-y-1">
        <div className="h-32 w-48 rounded-lg border border-dashed border-border">
          <BlurImage alt="Missing source" />
        </div>
        <figcaption className="text-xs text-muted-foreground">No src, no fallback: renders nothing</figcaption>
      </figure>
    </div>
  );
}

function CustomClassNames() {
  return (
    <div className="h-40 w-40">
      <BlurImage
        src={placeholderImage(400, 400, 'Avatar', 20)}
        alt="Team avatar"
        classNames={{ root: 'rounded-full ring-2 ring-primary', image: 'grayscale' }}
      />
    </div>
  );
}

function Gallery() {
  return (
    <div className="grid max-w-xl grid-cols-3 gap-2">
      {[0, 60, 120, 180, 240, 300].map((hue, index) => (
        <div key={hue} className="aspect-video overflow-hidden rounded-md">
          <BlurImage
            src={placeholderImage(320, 180, `Photo ${index + 1}`, hue)}
            lqipSrc={placeholderImage(16, 9, '', hue)}
            alt={`Photo ${index + 1}`}
          />
        </div>
      ))}
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Blur Image',
  description: 'An image that fills its container, with an optional blurred low-quality placeholder and a fallback.',
  covers: ['BlurImage'],
  stories: [
    { name: 'Basic', render: Basic },
    { name: 'With blurred placeholder', description: '`lqipSrc` shows blurred until the main image has loaded.', render: WithPlaceholder },
    { name: 'Fallbacks', render: Fallbacks },
    { name: 'Custom classNames', render: CustomClassNames },
    { name: 'Gallery', render: Gallery },
  ],
});
