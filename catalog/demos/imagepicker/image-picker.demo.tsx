import { useState } from 'react';
import {
  CIRCULAR_CROP,
  FREE_CROP,
  ImagePicker,
  SQUARE_CROP,
  useImagePickerData,
} from '@publikit/imagepicker';
import { defineDemo, usePreviewEnv } from '../../kit';
import { AVATAR, AVATAR_LABELS, PRESETS, failingUpload, fakeUpload } from './sample';

function Caption({ children }: { children: string }) {
  return <p className="text-xs text-muted-foreground">{children}</p>;
}

function Avatar() {
  const { locale } = usePreviewEnv();
  const [empty, setEmpty] = useState<string | null>(null);
  const [filled, setFilled] = useState<string | null>(AVATAR);
  return (
    <div className="flex flex-wrap gap-10">
      <div className="space-y-2">
        <ImagePicker
          config={CIRCULAR_CROP}
          presets={PRESETS}
          initials="DW"
          alt="Dana Whitfield"
          labels={AVATAR_LABELS[locale]}
          value={empty}
          onChange={setEmpty}
          onUpload={fakeUpload}
        />
        <Caption>Empty: initials</Caption>
      </div>
      <div className="space-y-2">
        <ImagePicker
          config={CIRCULAR_CROP}
          presets={PRESETS}
          initials="DW"
          alt="Dana Whitfield"
          labels={AVATAR_LABELS[locale]}
          value={filled}
          onChange={setFilled}
          onUpload={fakeUpload}
        />
        <Caption>With a picture: the dialog offers Remove</Caption>
      </div>
    </div>
  );
}

function ShapesAndSizes() {
  const [circle, setCircle] = useState<string | null>(null);
  const [square, setSquare] = useState<string | null>(null);
  const [free, setFree] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap items-end gap-10">
      <div className="space-y-2">
        <ImagePicker config={CIRCULAR_CROP} initials="A" value={circle} onChange={setCircle} onUpload={fakeUpload} />
        <Caption>CIRCULAR_CROP, default</Caption>
      </div>
      <div className="space-y-2">
        <ImagePicker config={CIRCULAR_CROP} size="large" initials="A" value={circle} onChange={setCircle} onUpload={fakeUpload} />
        <Caption>CIRCULAR_CROP, large</Caption>
      </div>
      <div className="space-y-2">
        <ImagePicker
          config={SQUARE_CROP}
          initials="N"
          alt="Newsroom logo"
          labels={{ changeTitle: 'Change logo', cropTitle: 'Crop the logo', uploadLabel: 'Upload a logo', removeLabel: 'Remove logo' }}
          value={square}
          onChange={setSquare}
          onUpload={fakeUpload}
        />
        <Caption>SQUARE_CROP</Caption>
      </div>
      <div className="space-y-2">
        <ImagePicker config={FREE_CROP} size="large" initials="C" alt="Cover" value={free} onChange={setFree} onUpload={fakeUpload} />
        <Caption>FREE_CROP, large (any aspect ratio)</Caption>
      </div>
    </div>
  );
}

function Onboarding() {
  const [value, setValue] = useImagePickerData();
  return (
    <div className="space-y-3">
      <ImagePicker mode="onboarding" config={CIRCULAR_CROP} presets={PRESETS} initials="?" value={value} onChange={setValue} />
      <Caption>
        {value
          ? `Returned: type "${value.type}", ${value.blob ? `${value.blob.size} byte blob` : 'no blob'}`
          : 'Nothing is uploaded in this mode: the picker returns a blob for the host to upload later.'}
      </Caption>
    </div>
  );
}

function Features() {
  const [noPresets, setNoPresets] = useState<string | null>(AVATAR);
  const [noRemove, setNoRemove] = useState<string | null>(AVATAR);
  return (
    <div className="flex flex-wrap gap-10">
      <div className="space-y-2">
        <ImagePicker
          config={CIRCULAR_CROP}
          presets={PRESETS}
          features={{ presets: false }}
          value={noPresets}
          onChange={setNoPresets}
          onUpload={fakeUpload}
        />
        <Caption>Presets off: upload only</Caption>
      </div>
      <div className="space-y-2">
        <ImagePicker
          config={CIRCULAR_CROP}
          presets={PRESETS}
          features={{ remove: false }}
          value={noRemove}
          onChange={setNoRemove}
          onUpload={fakeUpload}
        />
        <Caption>Remove off</Caption>
      </div>
      <div className="space-y-2">
        <ImagePicker config={CIRCULAR_CROP} initials="DW" value={null} onChange={() => undefined} onUpload={fakeUpload} disabled />
        <Caption>Disabled</Caption>
      </div>
    </div>
  );
}

function Errors() {
  const [value, setValue] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-3">
      <ImagePicker
        config={CIRCULAR_CROP}
        presets={PRESETS.slice(0, 6)}
        initials="DW"
        value={value}
        onChange={setValue}
        onUpload={failingUpload}
        onError={setError}
      />
      <p role="status" className="text-xs text-muted-foreground">
        {error ? `onError: ${error}` : 'The upload always fails here. Pick a preset to see what `onError` receives.'}
      </p>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/imagepicker',
  title: 'Image Picker',
  description:
    'A picture button that opens a dialog to choose a preset or upload and crop an image. Built from parts (`ImagePicker` + `ImagePickerTrigger` + `ImagePickerContent`). Edit mode uploads through `onUpload` and returns a URL; onboarding mode returns a blob.',
  covers: ['useImagePickerData', 'ImagePicker', 'ImagePickerTrigger', 'ImagePickerContent'],
  stories: [
    { name: 'Avatar', description: 'Circular crop with presets. The copy follows the toolbar language.', render: Avatar },
    { name: 'Shapes and sizes', render: ShapesAndSizes },
    { name: 'Onboarding mode', render: Onboarding },
    { name: 'Features and disabled', render: Features },
    { name: 'Upload error', render: Errors },
  ],
});
