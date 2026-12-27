import { useState } from 'react';
import { format } from 'date-fns';
import { History } from 'lucide-react';
import { LiveTimestamp } from '@publikit/ui';
import { defineDemo, usePreviewEnv } from '../../kit';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const AGES = [
  { label: 'Just now', offset: 20_000 },
  { label: 'Minutes', offset: 12 * MINUTE },
  { label: 'Hours', offset: 5 * HOUR },
  { label: 'Days', offset: 3 * DAY },
  { label: 'Months', offset: 75 * DAY },
  { label: 'In the future', offset: -2 * HOUR },
];

const ICON_SIZES = ['xs', 'sm', 'md'] as const;

function useNow(): number {
  const [now] = useState(() => Date.now());
  return now;
}

function Ages() {
  const { dateLocale } = usePreviewEnv();
  const now = useNow();
  return (
    <dl className="grid max-w-sm grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
      {AGES.map((age) => (
        <div key={age.label} className="contents">
          <dt className="text-muted-foreground">{age.label}</dt>
          <dd>
            <LiveTimestamp date={new Date(now - age.offset)} locale={dateLocale} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Icons() {
  const { dateLocale } = usePreviewEnv();
  const now = useNow();
  const date = new Date(now - 5 * HOUR);
  return (
    <div className="flex flex-wrap items-center gap-6 text-sm">
      {ICON_SIZES.map((iconSize) => (
        <LiveTimestamp key={iconSize} date={date} locale={dateLocale} showIcon iconSize={iconSize} />
      ))}
      <LiveTimestamp date={date} locale={dateLocale} showIcon slots={{ icon: History }} />
      <LiveTimestamp date={date} locale={dateLocale} showIcon classNames={{ icon: 'text-primary' }} />
    </div>
  );
}

function Inputs() {
  const { dateLocale } = usePreviewEnv();
  const now = useNow();
  return (
    <div className="flex flex-wrap items-center gap-6 text-sm">
      <LiveTimestamp date={new Date(now - 2 * DAY).toISOString()} locale={dateLocale} />
      <LiveTimestamp date="not a date" locale={dateLocale} fallback="Unknown time" />
      <span className="w-24">
        <LiveTimestamp date={new Date(now - 400 * DAY)} locale={dateLocale} className="max-w-full" />
      </span>
    </div>
  );
}

function Formatters() {
  const { dateLocale } = usePreviewEnv();
  const now = useNow();
  return (
    <LiveTimestamp
      date={new Date(now - 3 * DAY)}
      locale={dateLocale}
      showIcon
      formatRelative={(date) => format(date, 'EEE HH:mm', { locale: dateLocale })}
      formatAbsolute={(date) => format(date, "yyyy-MM-dd 'at' HH:mm:ss", { locale: dateLocale })}
      classNames={{
        root: 'rounded-full bg-muted px-2 py-1 text-xs',
        icon: 'text-primary',
        text: 'font-medium',
        tooltip: 'font-mono',
      }}
    />
  );
}

function InFeed() {
  const { dateLocale } = usePreviewEnv();
  const now = useNow();
  return (
    <ul className="max-w-md divide-y divide-border rounded-lg border border-border">
      {[
        { text: 'Maya published “Harbour festival opens”', offset: 4 * MINUTE },
        { text: 'Jonas commented on the budget', offset: 3 * HOUR },
        { text: 'Aylin joined the office', offset: 9 * DAY },
      ].map((row) => (
        <li key={row.text} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
          <span className="min-w-0 truncate">{row.text}</span>
          <LiveTimestamp date={new Date(now - row.offset)} locale={dateLocale} className="shrink-0 text-xs text-muted-foreground" />
        </li>
      ))}
    </ul>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Live Timestamp',
  description: 'A relative time that keeps itself current while visible; the tooltip shows the full date. The locale follows the toolbar.',
  covers: ['LiveTimestamp'],
  stories: [
    { name: 'Ages', render: Ages },
    { name: 'Icons', description: 'The default icon in three sizes, an icon slot, and `classNames.icon`.', render: Icons },
    { name: 'Inputs', description: 'An ISO string, an invalid date with a fallback, and a narrow container that truncates.', render: Inputs },
    { name: 'Custom formatters and classNames', render: Formatters },
    { name: 'In a feed', render: InFeed },
  ],
});
