import { useMemo, useState } from 'react';
import { Button, Input, Label } from '@publikit/ui';
import {
  clamp,
  debounce,
  getErrorMessage,
  getLocalizedText,
  localeCode,
  pseudoRandom,
  pseudoRandomBars,
  runWithConcurrency,
  toggleArrayValue,
} from '@publikit/utils';
import { defineDemo, usePreviewEnv } from '../../kit';

function NumbersAndArrays() {
  const [value, setValue] = useState(120);
  const [tags, setTags] = useState<string[]>(['draft', 'feature']);
  return (
    <div className="max-w-md space-y-4 text-sm">
      <div className="space-y-1.5">
        <Label htmlFor="clamp-value">clamp(value, 0, 100)</Label>
        <div className="flex items-center gap-3">
          <Input
            id="clamp-value"
            type="number"
            className="w-28"
            value={String(value)}
            onChange={(event) => setValue(Number(event.target.value))}
          />
          <span className="font-mono tabular-nums">{clamp(value, 0, 100)}</span>
        </div>
      </div>
      <div className="space-y-2">
        <p className="text-muted-foreground">toggleArrayValue(tags, id)</p>
        <div className="flex flex-wrap gap-2">
          {['draft', 'feature', 'urgent'].map((tag) => (
            <Button
              key={tag}
              size="sm"
              variant={tags.includes(tag) ? 'default' : 'outline'}
              aria-pressed={tags.includes(tag)}
              onClick={() => setTags((current) => toggleArrayValue(current, tag))}
            >
              {tag}
            </Button>
          ))}
        </div>
        <p className="font-mono text-xs text-muted-foreground">{JSON.stringify(tags)}</p>
      </div>
    </div>
  );
}

function AsyncAndErrors() {
  const [log, setLog] = useState<string[]>([]);
  const [debounced, setDebounced] = useState('');
  const push = useMemo(
    () =>
      debounce((text: string) => {
        setDebounced(text);
        setLog((current) => [...current.slice(-4), `debounce → ${text}`]);
      }, 300),
    [],
  );

  return (
    <div className="max-w-md space-y-4 text-sm">
      <div className="space-y-1.5">
        <Label htmlFor="debounce-input">debounce(fn, 300)</Label>
        <Input
          id="debounce-input"
          onChange={(event) => {
            push(event.target.value);
          }}
        />
        <p className="text-muted-foreground">Settled value: {debounced || '—'}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            void runWithConcurrency([1, 2, 3, 4], 2, (item) =>
              new Promise<void>((resolve) => {
                window.setTimeout(() => {
                  setLog((current) => [...current.slice(-4), `job ${item} done`]);
                  resolve();
                }, 200 * item);
              }),
            );
          }}
        >
          runWithConcurrency(4 jobs, 2)
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            setLog((current) => [
              ...current.slice(-4),
              getErrorMessage(new Error('Save failed'), 'Unknown'),
            ])
          }
        >
          getErrorMessage
        </Button>
      </div>
      <ul className="space-y-1 font-mono text-xs text-muted-foreground">
        {log.map((line, index) => (
          <li key={`${line}-${index}`}>{line}</li>
        ))}
      </ul>
    </div>
  );
}

function LocalizedAndRandom() {
  const { locale } = usePreviewEnv();
  const map = { en: 'Headline', tr: 'Manşet', ar: 'عنوان' };
  const bars = pseudoRandomBars(8, 0.08, 0.92, 42);
  return (
    <div className="max-w-md space-y-4 text-sm">
      <p>
        <span className="font-mono text-xs text-muted-foreground">localeCode({locale})</span> →{' '}
        <span className="font-mono">{localeCode(locale)}</span>
      </p>
      <p>
        <span className="font-mono text-xs text-muted-foreground">getLocalizedText(map, {locale})</span> →{' '}
        {getLocalizedText(map, locale)}
      </p>
      <p className="font-mono text-xs text-muted-foreground">
        pseudoRandom(42) → {pseudoRandom(42).toFixed(4)}
      </p>
      <div role="img" className="flex h-16 items-end gap-1" aria-label="pseudoRandomBars">
        {bars.map((height, index) => (
          <span key={index} className="w-4 rounded-sm bg-primary/70" style={{ height: `${Math.max(height * 100, 8)}%` }} />
        ))}
      </div>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/utils',
  title: 'Helpers',
  description: 'Array, async, error, locale and deterministic random helpers.',
  covers: [
    'clamp',
    'toggleArrayValue',
    'debounce',
    'runWithConcurrency',
    'getErrorMessage',
    'getLocalizedText',
    'localeCode',
    'pseudoRandom',
    'pseudoRandomBars',
  ],
  stories: [
    { name: 'Numbers and arrays', render: NumbersAndArrays },
    { name: 'Async and errors', render: AsyncAndErrors },
    { name: 'Locale and random', render: LocalizedAndRandom },
  ],
});
