import { useState } from 'react';
import {
  UiLabelsProvider,
  Button,
  DatePicker,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  NumberScrubber,
  SearchInput,
} from '@publikit/ui';
import { defineDemo, usePreviewEnv } from '../../kit';

function Controls() {
  const { dateLocale } = usePreviewEnv();
  const [query, setQuery] = useState('budget');
  const [width, setWidth] = useState(320);
  const [date, setDate] = useState<Date | undefined>(new Date(2026, 4, 14));

  return (
    <div className="flex flex-wrap items-center gap-3">
      <SearchInput value={query} onValueChange={setQuery} className="w-56" />
      <div className="w-28">
        <NumberScrubber value={width} onChange={setWidth} label="W" suffix="px" aria-label="Width" />
      </div>
      <DatePicker value={date} onChange={setDate} locale={dateLocale} />
      <Dialog>
        <DialogTrigger render={<Button variant="outline" />}>Open dialog</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Close button label</DialogTitle>
            <DialogDescription>The close button of this dialog is named by the provider.</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Defaults() {
  return <Controls />;
}

function Overridden() {
  return (
    <UiLabelsProvider
      labels={{
        clear: 'Temizle',
        increment: 'Artır',
        decrement: 'Azalt',
        chooseDate: 'Tarih seç',
        previousMonth: 'Önceki ay',
        nextMonth: 'Sonraki ay',
        close: 'Kapat',
      }}
    >
      <Controls />
    </UiLabelsProvider>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Base Labels',
  description:
    'Supplies translated accessible names to `@publikit/ui` parts and components once, at the root. The labels are not visible: inspect the clear button, the spinners, the date trigger and the dialog close button.',
  covers: ['UiLabelsProvider'],
  stories: [
    { name: 'Default labels', description: 'Without a provider the built-in English names apply.', render: Defaults },
    {
      name: 'Provider overrides',
      description: 'The same controls with Turkish names from `UiLabelsProvider`. Labels left out keep their default.',
      render: Overridden,
    },
  ],
});
