import { useState } from 'react';
import {
  CIRCULAR_CROP,
  ImagePicker,
  ImagePickerLabelsProvider,
  useImagePickerLabels,
  type ImagePickerLabels,
} from '@publikit/imagepicker';
import { defineDemo } from '../../kit';
import { PRESETS, fakeUpload } from './sample';

const TURKISH: Partial<ImagePickerLabels> = {
  changeTitle: 'Görseli değiştir',
  chooseTitle: 'Görsel seç',
  cropTitle: 'Görseli kırp',
  uploadLabel: 'Görsel yükle',
  removeLabel: 'Görseli kaldır',
  presetsTab: 'Hazır görseller',
  uploadTab: 'Yükle',
  dropHint: 'Veya bir görsel bırakın',
  presets: 'Hazır görseller',
};

function Translated() {
  const [primary, setPrimary] = useState<string | null>(null);
  const [override, setOverride] = useState<string | null>(null);
  return (
    <ImagePickerLabelsProvider labels={TURKISH}>
      <div className="flex flex-wrap gap-10">
        <ImagePicker
          config={CIRCULAR_CROP}
          presets={PRESETS}
          initials="A"
          value={primary}
          onChange={setPrimary}
          onUpload={fakeUpload}
        />
        <ImagePicker
          config={CIRCULAR_CROP}
          presets={PRESETS}
          initials="B"
          labels={{ changeTitle: 'Profil fotoğrafını değiştir' }}
          value={override}
          onChange={setOverride}
          onUpload={fakeUpload}
        />
      </div>
    </ImagePickerLabelsProvider>
  );
}

function TitleLabel() {
  const labels = useImagePickerLabels();
  return <span className="text-sm text-muted-foreground">labels.chooseTitle: {labels.chooseTitle}</span>;
}

function ReadingLabels() {
  return (
    <div className="flex flex-col gap-2">
      <TitleLabel />
      <ImagePickerLabelsProvider labels={TURKISH}>
        <TitleLabel />
      </ImagePickerLabelsProvider>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/imagepicker',
  title: 'Labels provider',
  description: 'Translate every image picker below one provider; a picker’s own `labels` still wins.',
  covers: ['ImagePickerLabelsProvider', 'useImagePickerLabels'],
  stories: [
    { name: 'Translated pickers', description: 'The second picker overrides its change title.', render: Translated },
    { name: 'Reading labels', description: '`useImagePickerLabels` outside and inside a provider.', render: ReadingLabels },
  ],
});
