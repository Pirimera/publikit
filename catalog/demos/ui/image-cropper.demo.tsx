import { useEffect, useState } from 'react';
import {
  Button,
  ImageCropper,
  ImageCropperFlip,
  ImageCropperGrid,
  ImageCropperHandle,
  ImageCropperImage,
  ImageCropperRotate,
  ImageCropperSelection,
  ImageCropperViewport,
  ImageCropperZoom,
  cropImage,
} from '@publikit/ui';
import type { ImageCrop } from '@publikit/ui';
import { defineDemo, placeholderImage } from '../../kit';

const PHOTO = placeholderImage(640, 420, 'Harbour at dusk', 200);
const PORTRAIT = placeholderImage(480, 480, 'Portrait', 320);

const CORNERS = ['nw', 'ne', 'se', 'sw'] as const;
const ALL_HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] as const;

const RATIOS = [
  { label: 'Free', value: undefined },
  { label: 'Square', value: 1 },
  { label: 'Wide', value: 16 / 9 },
  { label: 'Portrait', value: 3 / 4 },
] as const;

function FreeCrop() {
  return (
    <div className="max-w-md">
      <ImageCropper aria-label="Photo" src={PHOTO} minWidth={64} minHeight={64}>
        <ImageCropperViewport>
          <ImageCropperImage alt="Harbour at dusk" />
          <ImageCropperSelection>
            <ImageCropperGrid />
          </ImageCropperSelection>
          {ALL_HANDLES.map((position) => (
            <ImageCropperHandle key={position} position={position} />
          ))}
        </ImageCropperViewport>
      </ImageCropper>
    </div>
  );
}

function AspectRatio() {
  const [aspectRatio, setAspectRatio] = useState<number | undefined>(1);
  return (
    <div className="max-w-md space-y-3">
      <div className="flex flex-wrap gap-2">
        {RATIOS.map((ratio) => (
          <Button
            key={ratio.label}
            size="sm"
            variant={aspectRatio === ratio.value ? 'default' : 'outline'}
            aria-pressed={aspectRatio === ratio.value}
            onClick={() => setAspectRatio(ratio.value)}
          >
            {ratio.label}
          </Button>
        ))}
      </div>
      <ImageCropper aria-label="Cover photo" src={PHOTO} aspectRatio={aspectRatio}>
        <ImageCropperViewport>
          <ImageCropperImage alt="Harbour at dusk" />
          <ImageCropperSelection />
          {CORNERS.map((position) => (
            <ImageCropperHandle key={position} position={position} />
          ))}
        </ImageCropperViewport>
      </ImageCropper>
    </div>
  );
}

function CircleFrame() {
  return (
    <div className="max-w-xs">
      <ImageCropper aria-label="Profile photo" src={PORTRAIT} mode="frame" shape="circle" aspectRatio={1} maxZoom={4}>
        <ImageCropperViewport>
          <ImageCropperImage alt="Portrait" />
          <ImageCropperSelection aria-label="Avatar area" />
        </ImageCropperViewport>
        <div className="mt-3 flex items-center gap-2">
          <ImageCropperZoom />
          <ImageCropperRotate />
          <ImageCropperFlip />
          <ImageCropperFlip direction="vertical" />
        </div>
      </ImageCropper>
    </div>
  );
}

function Disabled() {
  return (
    <div className="max-w-md">
      <ImageCropper aria-label="Locked photo" src={PHOTO} aspectRatio={16 / 9} disabled>
        <ImageCropperViewport>
          <ImageCropperImage alt="Harbour at dusk" />
          <ImageCropperSelection />
          {CORNERS.map((position) => (
            <ImageCropperHandle key={position} position={position} />
          ))}
        </ImageCropperViewport>
      </ImageCropper>
    </div>
  );
}

function LoadFailure() {
  return (
    <div className="max-w-md">
      <ImageCropper aria-label="Missing photo" src="data:image/png;base64,AAAA" aspectRatio={16 / 9}>
        <ImageCropperViewport className="min-h-24 rounded-md border border-dashed">
          <ImageCropperImage alt="A file that cannot be decoded" />
          <ImageCropperSelection />
        </ImageCropperViewport>
      </ImageCropper>
    </div>
  );
}

function ControlledWithOutput() {
  const [crop, setCrop] = useState<ImageCrop>({ x: 80, y: 60, width: 240, height: 240 });
  const [result, setResult] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(
    () => () => {
      if (result) {
        URL.revokeObjectURL(result);
      }
    },
    [result],
  );

  async function save() {
    try {
      const file = await cropImage(PHOTO, crop, { width: 128 });
      setResult(URL.createObjectURL(file));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  return (
    <div className="grid max-w-2xl gap-6 md:grid-cols-[minmax(0,1fr)_12rem]">
      <ImageCropper aria-label="Thumbnail" src={PHOTO} aspectRatio={1} crop={crop} onCropChange={(next) => setCrop(next)}>
        <ImageCropperViewport>
          <ImageCropperImage alt="Harbour at dusk" />
          <ImageCropperSelection />
          {CORNERS.map((position) => (
            <ImageCropperHandle key={position} position={position} />
          ))}
        </ImageCropperViewport>
      </ImageCropper>
      <div className="space-y-3 text-sm">
        <p className="font-mono text-xs text-muted-foreground">
          x {Math.round(crop.x)} · y {Math.round(crop.y)} · {Math.round(crop.width)}×{Math.round(crop.height)}
        </p>
        <Button size="sm" onClick={() => void save()}>
          Crop to 128 px
        </Button>
        {result ? <img src={result} alt="Cropped thumbnail" className="size-32 rounded-md border" /> : null}
        {failed ? <p className="text-destructive">The image could not be cropped.</p> : null}
      </div>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Image Cropper',
  description:
    'Chooses the part of a picture to keep. The crop is a box in the image’s own pixels, ready to pass to `cropImage`.',
  covers: [
    'ImageCropper',
    'ImageCropperViewport',
    'ImageCropperImage',
    'ImageCropperSelection',
    'ImageCropperHandle',
    'ImageCropperGrid',
    'ImageCropperZoom',
    'ImageCropperRotate',
    'ImageCropperFlip',
    'cropImage',
  ],
  stories: [
    { name: 'Free crop', description: 'No aspect ratio; handles on every edge and corner; thirds grid while dragging.', render: FreeCrop },
    { name: 'Aspect ratio', description: 'Changing the ratio refits the crop about its middle.', render: AspectRatio },
    {
      name: 'Circle frame',
      description:
        '`mode="frame"` with `shape="circle"`: the selection stays still, the image pans and zooms under it. Zoom, rotate and flip controls below.',
      render: CircleFrame,
    },
    { name: 'Disabled', render: Disabled },
    { name: 'Image that fails to load', render: LoadFailure },
    {
      name: 'Controlled with output',
      description: 'A controlled `crop`, and `cropImage` writing the selected region to a file.',
      render: ControlledWithOutput,
    },
  ],
});
