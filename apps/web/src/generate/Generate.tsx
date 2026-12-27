import { useEffect, useMemo, useRef, useState } from 'react';
import { Braces, CheckCircle2, Database, FileChartColumn, Play, Radio, Square, TriangleAlert } from 'lucide-react';
import {
  Button,
  ScrollArea,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from '@publikit/ui';
import { readReport, ReportView, sourcesFor, type ReportResult } from '@publikit/generative';
import { usePreviewEnv } from 'publikit-catalog';
import { copy, example, fixture, scenarios, scope, type Scenario } from 'publikit-catalog/report-examples';

function Choice({
  label,
  options,
  value,
  change,
}: {
  label: string;
  options: string[];
  value: number;
  change: (index: number) => void;
}) {
  return (
    <div className="grid min-w-0 gap-2">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <Select
        value={String(value)}
        onValueChange={(next) => {
          if (next !== null) change(Number(next));
        }}
      >
        <SelectTrigger aria-label={label} className="w-full min-w-0 border-border bg-card">
          <SelectValue>{options[value]}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {options.map((text, i) => (
            <SelectItem key={text} value={String(i)}>
              {text}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

async function* replay(text: string, scene: Scenario, signal: AbortSignal, progress: (partial: string) => void) {
  const slow = scene === 'slow' || scene === 'interrupted';
  const bytes = new TextEncoder().encode(text);
  const step = slow ? Math.max(1, Math.ceil(bytes.length / 18)) : Math.max(bytes.length, 1);
  const preview = new TextDecoder();
  for (let i = 0; i < bytes.length; i += step) {
    if (slow) await new Promise((resolve) => setTimeout(resolve, 150));
    if (signal.aborted) return;
    if (scene === 'interrupted' && i >= bytes.length / 2) throw Error('Interrupted');
    const part = bytes.slice(i, i + step);
    progress(preview.decode(part, { stream: true }));
    yield part;
  }
}

export default function Generate() {
  const { locale } = usePreviewEnv();
  const t = copy[locale];
  const [prompt, setPrompt] = useState(0);
  const [scene, setScene] = useState<Scenario>('full');
  const [draft, setDraft] = useState<string | null>(null);
  const [iteration, setIteration] = useState(0);
  const [received, setReceived] = useState('');
  const [response, setResult] = useState<ReportResult | null>(null);
  const controller = useRef<AbortController | null>(null);
  const host = useMemo(() => example(locale, scene === 'empty'), [locale, scene]);
  const current = useMemo(
    () => ({
      ...scope,
      requestId: String(iteration),
      revision: scene,
      version: scene === 'version' ? '0' : scope.version,
    }),
    [scene, iteration],
  );
  const text = draft ?? fixture(prompt, scene === 'source');
  const [pending, setPending] = useState(true);
  const revoked = scene === 'revoked';
  const result: ReportResult | null = response ?? (pending ? { scope: current, status: 'loading' } : null);
  const busy = result?.status === 'loading';

  function run(reset = true) {
    controller.current?.abort();
    if (reset) setDraft(null);
    setReceived('');
    setResult(null);
    setPending(true);
    setIteration((n) => n + 1);
  }
  useEffect(() => {
    if (!pending) return;
    const handle = new AbortController();
    controller.current = handle;
    const signal = handle.signal;
    const sources = sourcesFor(host.data);
    async function load() {
      const next = await readReport(
        { scope: current, current: () => (revoked ? null : current), sources, signal },
        replay(text, scene, signal, (part) => setReceived((prev) => prev + part)),
      );
      if (!signal.aborted) setResult(next);
    }
    void load().catch(() => {
      if (!signal.aborted) setResult({ scope: current, status: 'fallback', reason: 'interrupted' });
    });
    return () => handle.abort();
  }, [current, host, pending, revoked, scene, text]);

  const rejected = result?.status === 'fallback';
  const message = revoked
    ? t.restricted
    : !result
      ? t.idle
      : result.status === 'ready'
        ? t.done
        : result.status === 'loading'
          ? t.loading
          : result.status === 'hidden'
            ? t.hidden
            : t.errors[result.reason];
  const formatNumber = new Intl.NumberFormat(locale).format;
  return (
    <ScrollArea className="h-full">
      <div className="mx-auto grid w-full max-w-6xl gap-5 p-4 sm:p-6 lg:p-8">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-semibold tracking-tight">{t.title}</h2>
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            <Radio className="size-4 text-primary" aria-hidden />
            {t.offline}
          </span>
        </header>
        <div className="grid min-w-0 items-end gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(11rem,0.55fr)_auto]">
          <Choice
            label={t.request}
            options={t.prompts}
            value={prompt}
            change={(i) => {
              setPrompt(i);
              run();
            }}
          />
          <Choice
            label={t.scene}
            options={scenarios.map((key) => t.cases[key])}
            value={scenarios.indexOf(scene)}
            change={(i) => {
              setScene(scenarios[i]);
              run();
            }}
          />
          <Button
            onClick={() => {
              if (busy) {
                controller.current?.abort();
                setPending(false);
                setResult({ scope: current, status: 'hidden' });
              } else run(false);
            }}
          >
            {busy ? <Square /> : <Play />}
            {busy ? t.stop : t.play}
          </Button>
        </div>
        <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
          <div className="grid min-w-0 gap-5">
            <section className="min-w-0 rounded-xl border bg-card p-4 text-card-foreground">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <Database className="size-4 text-primary" aria-hidden />
                {t.data}
              </h3>
              {revoked ? (
                <p className="text-sm text-muted-foreground">{t.hidden}</p>
              ) : (
                <dl className="divide-y">
                  {host.data.map((item) => (
                    <div key={item.key} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                      <dt>
                        <code dir="ltr" className="text-xs">
                          {item.key}
                        </code>
                      </dt>
                      <dd className="font-medium tabular-nums">
                        {item.type === 'Metric'
                          ? formatNumber(item.value)
                          : item.type === 'RecordList'
                            ? t.count(formatNumber(item.items.length), formatNumber(item.total))
                            : item.items.map((row) => formatNumber(row.value)).join(' / ') || '—'}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>
            <section className="grid min-w-0 gap-3 rounded-xl border bg-card p-4 text-card-foreground">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-semibold">
                  <Braces className="size-4 text-primary" aria-hidden />
                  {t.code}
                </h3>
              </div>
              <Textarea
                aria-label={t.code}
                dir="ltr"
                spellCheck={false}
                readOnly={busy || revoked}
                value={revoked ? '' : busy || (scene === 'interrupted' && rejected) ? received : text}
                className="min-h-40 w-full resize-y bg-surface-1 p-3 font-mono text-xs leading-6 md:text-xs"
                onChange={(event) => {
                  controller.current?.abort();
                  setPending(false);
                  setDraft(event.target.value);
                  setResult(null);
                }}
              />
            </section>
          </div>
          <section className="grid min-w-0 gap-4 rounded-xl border bg-surface-1 p-4 sm:p-5">
            <header className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <FileChartColumn className="size-4 text-primary" aria-hidden />
                {t.view}
              </h2>
              <p role="status" className="flex items-center gap-1.5 text-xs text-muted-foreground">
                {result?.status === 'ready' && <CheckCircle2 className="size-4 text-success" aria-hidden />}
                {rejected && <TriangleAlert className="size-4 text-warning" aria-hidden />}
                {message}
              </p>
            </header>
            {result && <ReportView {...host} current={revoked ? null : current} result={result} />}
          </section>
        </div>
      </div>
    </ScrollArea>
  );
}
