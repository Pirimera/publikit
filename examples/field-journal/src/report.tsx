import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownUp, SlidersHorizontal } from 'lucide-react';
import { Button } from '@publikit/ui';
import {
  catalogVersion,
  readReport,
  ReportView,
  sourcesFor,
  type ReportData,
  type ReportResult,
  type Scope,
} from '@publikit/generative';
import { copy, type Essay, type Locale, type Scenario } from './copy';

const time = { type: 'Metric', source: 'minutes' };
const list = { type: 'RecordList', source: 'essays' };

function gate() {
  let release!: () => void;
  const waiting = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { release, waiting };
}

// The recording contains only layout and source keys. Neither titles nor
// numbers cross this boundary. Delayed replies can finish out of order.
async function* recording(test: Scenario | null, listFirst: boolean, waiting: Promise<void>) {
  if (test === 'none') return;
  const sections = test === 'invalid' ? [{ ...time, source: 'unknown' }] : listFirst ? [list, time] : [time, list];
  const layout = JSON.stringify({ type: 'Report', sections, ...(test === 'action' && { action: 'delete' }) });
  const encode = new TextEncoder();
  yield encode.encode(layout.slice(0, 15));
  if (test === 'offline') throw new Error('Disconnected');
  if (test === 'timeout' || test === 'delay') await waiting;
  if (test === 'large') yield encode.encode(' '.repeat(17000));
  yield encode.encode(layout.slice(15));
  if (test === 'double') yield encode.encode(layout);
}

type Props = { rows: Essay[]; revision: number; session: number; locale: Locale; onSettled: () => void };
export function Report({ rows, revision, session, locale, onSettled }: Props) {
  const t = copy[locale];
  const format = new Intl.NumberFormat(locale).format;
  const [first, setFirst] = useState(false);
  const [choice, setChoice] = useState<Scenario>('delay');
  const [sample, setSample] = useState<{ revision: number; test: Scenario | null; id: number }>({
    revision,
    test: null,
    id: 0,
  });
  const [result, setResult] = useState<ReportResult>();
  const [discarded, setDiscarded] = useState(false);
  const [paused, setPaused] = useState(false);
  const held = useRef<ReturnType<typeof gate> | null>(null);
  const active = useRef<Scope | null>(null);
  const jobs = useRef(new Set<AbortController>());
  const current = useMemo<Scope>(
    () => ({
      scopeId: 'library-' + session,
      revision: String(revision),
      requestId: String(sample.id),
      version: catalogVersion,
    }),
    [session, revision, sample.id],
  );
  const minutes = rows.reduce((n, item) => n + item.minutes, 0);
  const data = useMemo<ReportData>(
    () => [
      { type: 'Metric', key: 'minutes', label: t.summary, description: t.summary, value: minutes, unit: t.minutes },
      {
        type: 'RecordList',
        key: 'essays',
        label: t.list,
        description: t.list,
        total: rows.length,
        items: rows.map(({ id, label, minutes }) => ({
          id,
          label,
          detail: new Intl.NumberFormat(locale).format(minutes) + ' ' + t.minutes,
        })),
      },
    ],
    [rows, minutes, t, locale],
  );
  const test = sample.revision === revision ? sample.test : null;
  useLayoutEffect(() => {
    const running = jobs.current;
    return () => {
      active.current = null;
      for (const job of running) job.abort();
      held.current?.release();
      held.current = null;
    };
  }, []);
  useLayoutEffect(() => {
    const stop = new AbortController();
    jobs.current.add(stop);
    active.current = current;
    const gateForReply = gate();
    if (test === 'delay') held.current = gateForReply;
    setPaused(!!held.current);
    setDiscarded(false);
    setResult({ scope: current, status: 'loading' });
    // Keep one paused transport alive across a filter edit to exercise
    // the revision check even if cancellation is ignored by a provider.
    void readReport(
      { scope: current, current: () => active.current, sources: sourcesFor(data), signal: stop.signal },
      recording(test, first, gateForReply.waiting),
    )
      .then((next) => {
        if (stop.signal.aborted || !active.current) return;
        if (held.current === gateForReply) {
          held.current = null;
          setPaused(false);
        }
        if (active.current === current) setResult(next);
        else if (next.status === 'hidden') setDiscarded(true);
      })
      .finally(() => {
        gateForReply.release();
        jobs.current.delete(stop);
      });
    return () => {
      if (held.current !== gateForReply) {
        stop.abort();
        gateForReply.release();
      }
    };
  }, [current, test, first, data]);

  useLayoutEffect(() => {
    if (result && result.status !== 'loading') onSettled();
  }, [result, onSettled]);

  function run(next: Scenario | null) {
    setSample((prev) => ({ revision, test: next, id: prev.id + 1 }));
  }
  const fallback = t.fallback + ' · ' + format(rows.length) + ' · ' + format(minutes) + ' ' + t.minutes;
  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold tracking-tight">
          {t.report}
        </h2>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setFirst(!first);
            run(null);
          }}
        >
          <ArrowDownUp aria-hidden />
          {first ? t.forward : t.reverse}
        </Button>
      </div>
      <div data-report={result?.status} data-reason={result?.status === 'fallback' ? result.reason : undefined}>
        {result && (
          <ReportView
            data={data}
            current={current}
            result={result}
            locale={locale}
            fallback={fallback}
            labels={{
              title: t.report,
              loading: t.loading,
              empty: t.empty,
              count: (shown, total) => shown + ' / ' + total,
            }}
          />
        )}
      </div>
      <details className="rounded-xl border bg-card text-sm">
        <summary className="cursor-pointer rounded-xl p-4 font-medium">
          <SlidersHorizontal className="mx-2 inline size-4" aria-hidden />
          {t.sample}
        </summary>
        <div className="flex flex-wrap items-end gap-3 px-4 pb-4">
          <label className="grid min-w-0 flex-1 gap-1.5 text-xs font-medium">
            {t.scenario}
            <select
              value={choice}
              onChange={(event) => setChoice(event.target.value as Scenario)}
              className="h-9 min-w-0 rounded-lg border bg-background px-2 text-sm text-foreground"
            >
              {Object.entries(t.cases).map(([value, text]) => (
                <option key={value} value={value}>
                  {text}
                </option>
              ))}
            </select>
          </label>
          <Button size="sm" disabled={paused} onClick={() => run(choice)}>
            {t.play}
          </Button>
        </div>
      </details>
      {paused && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span role="status">{t.waiting}</span>
          <Button variant="outline" size="sm" onClick={() => held.current?.release()}>
            {t.finish}
          </Button>
        </div>
      )}
      {discarded && (
        <p role="status" className="text-sm text-muted-foreground">
          {t.stale}
        </p>
      )}
    </div>
  );
}
