import { useState } from 'react';
import { ImagePlus } from 'lucide-react';
import {
  CIRCULAR_CROP,
  FREE_CROP,
  ImagePicker,
  ImagePickerContent,
  ImagePickerCrop,
  useImagePickerData,
  ImagePickerPresets,
  ImagePickerTrigger,
  ImagePickerUpload,
  SQUARE_CROP,
} from '@publikit/imagepicker';
import { Button } from '@publikit/ui';
import { defineDemo } from '../../kit';
import { AVATAR, PRESETS, fakeUpload } from './sample';

const noopUpload = () => Promise.resolve(null);

function Triggers() {
  return (
    <div className="flex flex-wrap items-center gap-6">
      <ImagePicker config={CIRCULAR_CROP} value={null} onChange={() => undefined} onUpload={noopUpload} initials="DW">
        <ImagePickerTrigger />
      </ImagePicker>
      <ImagePicker config={CIRCULAR_CROP} value={AVATAR} onChange={() => undefined} onUpload={noopUpload} initials="DW">
        <ImagePickerTrigger />
      </ImagePicker>
      <ImagePicker config={CIRCULAR_CROP} value={AVATAR} onChange={() => undefined} onUpload={noopUpload} initials="DW" size="large">
        <ImagePickerTrigger />
      </ImagePicker>
      <ImagePicker config={SQUARE_CROP} value={null} onChange={() => undefined} onUpload={noopUpload} initials="N">
        <ImagePickerTrigger />
      </ImagePicker>
      <ImagePicker
        config={SQUARE_CROP}
        value={null}
        onChange={() => undefined}
        onUpload={noopUpload}
        initials="N"
        slots={{ camera: ImagePlus }}
      >
        <ImagePickerTrigger />
      </ImagePicker>
      <ImagePicker config={CIRCULAR_CROP} value={null} onChange={() => undefined} onUpload={noopUpload} initials="DW" disabled>
        <ImagePickerTrigger />
      </ImagePicker>
    </div>
  );
}

function Presets() {
  const [round, setRound] = useState<string | null>(PRESETS[1].url);
  const [square, setSquare] = useState<string | null>(null);
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <ImagePicker
        open
        onOpenChange={() => undefined}
        config={CIRCULAR_CROP}
        presets={PRESETS}
        value={round}
        onChange={setRound}
        onUpload={fakeUpload}
        features={{ remove: false }}
      >
        <ImagePickerPresets />
      </ImagePicker>
      <ImagePicker
        open
        onOpenChange={() => undefined}
        config={SQUARE_CROP}
        presets={PRESETS.slice(0, 6)}
        value={square}
        onChange={setSquare}
        onUpload={fakeUpload}
        features={{ remove: false }}
      >
        <ImagePickerPresets />
      </ImagePicker>
    </div>
  );
}

function Upload() {
  const [value, setValue] = useImagePickerData();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="max-w-md space-y-3">
      <ImagePicker mode="onboarding" className="flex w-full flex-col" config={FREE_CROP} value={value} onError={setError}
        onChange={next => { setError(null); setValue(next); }}>
        <ImagePickerUpload />
        <ImagePickerCrop />
      </ImagePicker>
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {error ?? (value?.blob ? `Received ${value.blob.size} bytes` : 'Drop or choose a file and apply the crop.')}
      </p>
    </div>
  );
}

function CropOpen() {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  return (
    <div className="max-w-md">
      <Button variant="outline" onClick={() => setOpen(true)}>
        Open the dialog
      </Button>
      <ImagePicker
        open={open}
        onOpenChange={setOpen}
        config={CIRCULAR_CROP}
        value={url}
        onChange={setUrl}
        onUpload={fakeUpload}
        features={{ presets: false, remove: false }}
      >
        <ImagePickerContent />
      </ImagePicker>
      <p className="mt-2 text-xs text-muted-foreground">
        {url ? 'Crop applied.' : 'Open the dialog and choose a file to try the crop.'}
      </p>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/imagepicker',
  title: 'Image Picker parts',
  description:
    'The trigger, preset list, upload dropzone and dialog, composed under an ImagePicker root. Use them alone to inspect a part, or together as the default ImagePicker.',
  covers: [
    'ImagePicker',
    'ImagePickerTrigger',
    'ImagePickerContent',
    'ImagePickerPresets',
    'ImagePickerUpload',
    'ImagePickerCrop',
  ],
  stories: [
    { name: 'Trigger', description: 'Circle and rounded, empty and filled, large and disabled.', render: Triggers },
    { name: 'Presets', description: 'A Listbox of tiles; one tab stop.', render: Presets },
    { name: 'Upload dropzone', render: Upload },
    { name: 'Full dialog', description: 'Host-owned open button: Content without a Trigger.', render: CropOpen },
  ],
});
