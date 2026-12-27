import { useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { Button } from '@publikit/ui';
import { FREE_CROP, ImagePickerDialog, SQUARE_CROP } from '@publikit/imagepicker';
import { defineDemo, usePreviewEnv } from '../../kit';
import { AVATAR_LABELS, PRESETS, fakeUpload } from './sample';

function Result({ url }: { url: string | null }) {
  return url ? (
    <img src={url} alt="Chosen" className="h-16 w-16 rounded-lg border object-cover" />
  ) : (
    <span className="text-xs text-muted-foreground">No image yet</span>
  );
}

function WithPresets() {
  const { locale } = usePreviewEnv();
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  return (
    <div className="flex items-center gap-4">
      <Button variant="outline" onClick={() => setOpen(true)}>
        <ImagePlus />
        Add image
      </Button>
      <Result url={url} />
      <ImagePickerDialog
        open={open}
        onOpenChange={setOpen}
        config={SQUARE_CROP}
        presets={PRESETS}
        value={url}
        onChange={setUrl}
        onUpload={fakeUpload}
        title="Add an image to the carousel"
        labels={AVATAR_LABELS[locale]}
      />
    </div>
  );
}

function UploadOnly() {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  return (
    <div className="flex items-center gap-4">
      <Button variant="outline" onClick={() => setOpen(true)}>
        <ImagePlus />
        Upload a cover
      </Button>
      <Result url={url} />
      <ImagePickerDialog
        open={open}
        onOpenChange={setOpen}
        config={FREE_CROP}
        value={url}
        onChange={setUrl}
        onUpload={fakeUpload}
        features={{ remove: false }}
      />
    </div>
  );
}

function Open() {
  const { locale } = usePreviewEnv();
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState<string | null>(PRESETS[2].url);
  return (
    <div className="p-4">
      <Button variant="outline" onClick={() => setOpen(true)}>
        Open the dialog
      </Button>
      <ImagePickerDialog
        open={open}
        onOpenChange={setOpen}
        config={SQUARE_CROP}
        presets={PRESETS}
        value={url}
        onChange={setUrl}
        onUpload={fakeUpload}
        labels={AVATAR_LABELS[locale]}
      />
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/imagepicker',
  title: 'Image Picker Dialog',
  description: 'The picker dialog without its own trigger, for flows that open it themselves. It always uploads through `onUpload`.',
  covers: ['ImagePickerDialog', 'ImagePickerContent'],
  stories: [
    { name: 'With presets and a custom title', render: WithPresets },
    { name: 'Upload only, free crop', description: 'No presets and no remove action; the default title.', render: UploadOnly },
    {
      name: 'Selected preset',
      description: 'The host opens it, with a preset already selected and the remove action.',
      render: Open,
    },
  ],
});
