import { useState } from 'react';
import { CalendarView } from '@publikit/views';
import { defineDemo } from '../../kit';
import { ArticleRow } from './article-items';
import { ARTICLES, articleDate, type Article } from './sample-data';

function Default() {
  const [selectedId, setSelectedId] = useState<string | null>('article-1');
  return (
    <CalendarView<Article>
      items={ARTICLES}
      selectedItemId={selectedId}
      onItemSelect={(item) => setSelectedId(item.id)}
      getDate={articleDate}
      renderItem={(item, state) => <ArticleRow item={item} state={state} />}
    />
  );
}

interface Shift {
  id: string;
  title: string;
  desk: string;
  startsOn: Date;
}

const TODAY = new Date();

function dayFromToday(offset: number): Date {
  return new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() + offset);
}

const SHIFTS: Shift[] = [
  { id: 'shift-1', title: 'Morning desk', desk: 'Politics', startsOn: dayFromToday(0) },
  { id: 'shift-2', title: 'Evening desk', desk: 'Politics', startsOn: dayFromToday(0) },
  { id: 'shift-3', title: 'Weekend cover', desk: 'Sport', startsOn: dayFromToday(2) },
  { id: 'shift-4', title: 'Election night', desk: 'Politics', startsOn: dayFromToday(5) },
  { id: 'shift-5', title: 'Budget live blog', desk: 'Business', startsOn: dayFromToday(9) },
];

function CustomDateAndCopy() {
  return (
    <CalendarView<Shift>
      items={SHIFTS}
      getDate={(shift) => shift.startsOn}
      itemsHeading="Shifts"
      clearDayLabel="All days"
      labels={{ noItems: 'No shifts on this day' }}
      renderItem={(shift) => (
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="font-medium">{shift.title}</span>
          <span className="text-xs text-muted-foreground">{shift.desk}</span>
        </div>
      )}
    />
  );
}

function Loading() {
  return <CalendarView<Article> items={[]} loading renderItem={() => null} />;
}

function Empty() {
  return <CalendarView<Article> items={[]} renderItem={() => null} />;
}

export default defineDemo({
  entry: '@publikit/views',
  title: 'Calendar View',
  description:
    'A month calendar beside the items grouped by day. Days that have items are tinted; picking a day narrows the list, picking it again (or “Show all”) clears it.',
  covers: ['CalendarView'],
  stories: [
    { name: 'Default', description: '`getDate` reads `createdAt`; rows are selectable.', render: Default },
    {
      name: 'Custom date and copy',
      description: '`getDate` reads another field; `itemsHeading`, `clearDayLabel` and `labels` replace the copy. Pick an untinted day for the empty message.',
      render: CustomDateAndCopy,
    },
    { name: 'Loading', render: Loading },
    { name: 'Empty', render: Empty },
  ],
});
