import { useState } from 'react';
import { formatRelativeTimeShort, getDateGroup, getRelativeTimeParts } from '@publikit/utils';
import { defineDemo, usePreviewEnv } from '../../kit';

const MINUTE = 60_000;
const OFFSETS: readonly (readonly [string, number])[] = [
  ['20 seconds ago', -20_000],
  ['5 minutes ago', -5 * MINUTE],
  ['3 hours ago', -180 * MINUTE],
  ['yesterday', -26 * 60 * MINUTE],
  ['4 days ago', -4 * 24 * 60 * MINUTE],
  ['3 weeks ago', -21 * 24 * 60 * MINUTE],
  ['5 months ago', -150 * 24 * 60 * MINUTE],
  ['in 2 hours', 120 * MINUTE],
  ['in 5 days', 5 * 24 * 60 * MINUTE],
];

function Dates() {
  const { locale } = usePreviewEnv();
  const [now] = useState(() => new Date());
  return (
    <table className="w-full max-w-3xl text-start text-sm">
      <caption className="sr-only">Relative dates</caption>
      <thead>
        <tr className="border-b border-border text-xs text-muted-foreground">
          {['Date', 'formatRelativeTimeShort', 'getRelativeTimeParts', 'getDateGroup'].map((cell) => (
            <th key={cell} scope="col" className="py-2 pe-4 text-start font-medium">
              {cell}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {OFFSETS.map(([label, offset]) => {
          const date = new Date(now.getTime() + offset);
          const parts = getRelativeTimeParts(date, now);
          return (
            <tr key={label} className="border-b border-border last:border-b-0">
              <td className="py-2 pe-4 font-mono text-xs text-muted-foreground">{label}</td>
              <td className="py-2 pe-4 tabular-nums">{formatRelativeTimeShort(date, { baseDate: now, locale })}</td>
              <td className="py-2 pe-4 tabular-nums">
                {parts.value} {parts.unit} · {parts.tense}
              </td>
              <td className="py-2 pe-4 font-mono text-xs">{getDateGroup(date, now)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export default defineDemo({
  entry: '@publikit/utils',
  title: 'Date',
  description:
    'Relative time helpers. The short form follows the toolbar locale; the parts and the group are stable keys the host labels itself.',
  covers: ['formatRelativeTimeShort', 'getRelativeTimeParts', 'getDateGroup'],
  stories: [{ name: 'Relative times', render: Dates }],
});
