import { useState } from 'react';
import { Input, Label } from '@publikit/ui';
import {
  calculateUsagePercentage,
  formatBytes,
  formatCompactNumber,
  formatDuration,
  formatNumber,
} from '@publikit/utils';
import { defineDemo, usePreviewEnv } from '../../kit';

function Table({ caption, head, rows }: { caption: string; head: readonly string[]; rows: readonly (readonly string[])[] }) {
  return (
    <table className="w-full max-w-2xl text-start text-sm">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="border-b border-border text-xs text-muted-foreground">
          {head.map((cell) => (
            <th key={cell} scope="col" className="py-2 pe-4 text-start font-medium">
              {cell}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row[0]} className="border-b border-border last:border-b-0">
            {row.map((cell, index) => (
              <td
                key={head[index]}
                className={index === 0 ? 'py-2 pe-4 font-mono text-xs text-muted-foreground' : 'py-2 pe-4 tabular-nums'}
              >
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Numbers() {
  const { locale } = usePreviewEnv();
  const [raw, setRaw] = useState('1234567.891');
  const value = Number(raw);
  return (
    <div className="space-y-4">
      <div className="max-w-xs space-y-1.5">
        <Label htmlFor="format-value">Value</Label>
        <Input id="format-value" inputMode="decimal" value={raw} onChange={(event) => setRaw(event.target.value)} />
      </div>
      <Table
        caption="Number formatting"
        head={['Call', `Locale “${locale}”`, 'No locale']}
        rows={[
          ['formatNumber(value)', formatNumber(value, locale), formatNumber(value)],
          [
            'formatNumber(value, { style: "percent" })',
            formatNumber(value / 1e7, locale, { style: 'percent' }),
            formatNumber(value / 1e7, undefined, { style: 'percent' }),
          ],
          ['formatCompactNumber(value)', formatCompactNumber(value, locale), formatCompactNumber(value)],
          ['formatBytes(value)', formatBytes(value, locale), formatBytes(value)],
          ['formatNumber(NaN)', formatNumber(Number.NaN, locale), formatNumber(Number.NaN)],
        ]}
      />
    </div>
  );
}

const BYTES = [0, 512, 1536, 1_240_000, 5_368_709_120, 3_298_534_883_328];
const DURATIONS = [0, 9, 75, 3599, 3600, 45_296];
const USAGE: readonly (readonly [number, number])[] = [
  [0, 100],
  [42, 100],
  [3, 8],
  [150, 100],
  [5, 0],
];

function BytesDurationsUsage() {
  const { locale } = usePreviewEnv();
  return (
    <div className="space-y-6">
      <Table
        caption="Bytes"
        head={['formatBytes', 'Result']}
        rows={BYTES.map((bytes) => [String(bytes), formatBytes(bytes, locale)])}
      />
      <Table
        caption="Durations"
        head={['formatDuration (seconds)', 'Result']}
        rows={DURATIONS.map((seconds) => [String(seconds), formatDuration(seconds)])}
      />
      <Table
        caption="Usage"
        head={['calculateUsagePercentage', 'Result']}
        rows={USAGE.map(([current, limit]) => [
          `${current} of ${limit}`,
          formatNumber(calculateUsagePercentage(current, limit) / 100, locale, { style: 'percent' }),
        ])}
      />
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/utils',
  title: 'Format',
  description: 'Number, size, duration and usage helpers. Change the language in the toolbar to see locale-aware ones follow.',
  covers: [
    'formatNumber',
    'formatCompactNumber',
    'formatBytes',
    'formatDuration',
    'calculateUsagePercentage',
  ],
  stories: [
    { name: 'Numbers', description: 'Type a value. The second column passes the toolbar language, the third passes none.', render: Numbers },
    { name: 'Bytes, durations and usage', render: BytesDurationsUsage },
  ],
});
