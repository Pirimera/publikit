import { useState } from 'react';
import {
  ColorPicker,
  ColorPickerContent,
  ColorPickerField,
  ColorPickerLabelsProvider,
  ColorPickerPopover,
  ColorPickerTrigger,
  useColorPickerLabels,
  type ColorPickerLabels,
} from '@publikit/colorpicker';
import { defineDemo } from '../../kit';

const TURKISH: Partial<ColorPickerLabels> = {
  swatch: 'Renk',
  hue: 'Ton',
  area: 'Doygunluk ve parlaklık',
  eyedropper: 'Renk seçici',
  random: 'Rastgele renk',
  copy: 'Rengi kopyala',
  copied: 'Kopyalandı',
  tintsShades: 'Açık & koyu',
  harmony: 'Uyum',
  preview: 'Seçili renk: {color}',
};

function Picker({ value, onChange, labels }: { value: string; onChange: (value: string) => void; labels?: Partial<ColorPickerLabels> }) {
  return (
    <ColorPicker value={value} onChange={onChange} alpha={false} labels={labels} className="flex items-center gap-2">
      <ColorPickerPopover>
        <ColorPickerTrigger />
        <ColorPickerContent />
      </ColorPickerPopover>
      <ColorPickerField />
    </ColorPicker>
  );
}

function Translated() {
  const [brand, setBrand] = useState('#6d5ef8');
  const [accent, setAccent] = useState('#22b8a7');
  return (
    <ColorPickerLabelsProvider labels={TURKISH}>
      <div className="flex flex-wrap items-center gap-4">
        <Picker value={brand} onChange={setBrand} />
        <Picker value={accent} onChange={setAccent} labels={{ swatch: 'Vurgu rengi' }} />
      </div>
    </ColorPickerLabelsProvider>
  );
}

function SwatchName() {
  const labels = useColorPickerLabels();
  return <span className="text-sm text-muted-foreground">labels.swatch: {labels.swatch}</span>;
}

function ReadingLabels() {
  return (
    <div className="flex flex-col gap-2">
      <SwatchName />
      <ColorPickerLabelsProvider labels={TURKISH}>
        <SwatchName />
      </ColorPickerLabelsProvider>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/colorpicker',
  title: 'Labels provider',
  description: 'Translate every color picker below one provider; a picker’s own `labels` still wins.',
  covers: ['ColorPickerLabelsProvider', 'useColorPickerLabels'],
  stories: [
    { name: 'Translated pickers', description: 'The second picker overrides its swatch name.', render: Translated },
    { name: 'Reading labels', description: '`useColorPickerLabels` outside and inside a provider.', render: ReadingLabels },
  ],
});
