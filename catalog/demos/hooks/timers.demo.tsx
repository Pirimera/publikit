import { useEffect, useState, type ReactNode } from 'react';
import { Button } from '@publikit/ui';
import { useElapsedSeconds, useLatestRef, useLiveTimestamp, useNow } from '@publikit/hooks';
import { formatDuration } from '@publikit/utils';
import { formatDistanceToNow } from 'date-fns';
import { defineDemo, usePreviewEnv } from '../../kit';

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border py-2 text-sm last:border-b-0">
      <dt className="font-mono text-xs text-muted-foreground">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function Timers() {
  const { dateLocale, locale } = usePreviewEnv();
  const now = useNow(60_000);
  const [startedAt, setStartedAt] = useState<number | null>(() => Date.now());
  const [postedAt] = useState(() => new Date(Date.now() - 50_000));
  const elapsed = useElapsedSeconds(startedAt);
  const livePostedAt = useLiveTimestamp(postedAt);
  return (
    <div className="max-w-md space-y-3">
      <dl>
        <Row label="useElapsedSeconds(startedAt)">
          <span className="font-mono tabular-nums">{startedAt === null ? 'stopped' : formatDuration(elapsed)}</span>
        </Row>
        <Row label="useNow(60_000)">
          <span className="font-mono tabular-nums">
            {new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(now)}
          </span>
        </Row>
        <Row label="useLiveTimestamp(postedAt)">
          {formatDistanceToNow(livePostedAt, { addSuffix: true, locale: dateLocale })}
        </Row>
      </dl>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={() => setStartedAt(Date.now())}>
          Restart
        </Button>
        <Button size="sm" variant="outline" onClick={() => setStartedAt(null)} disabled={startedAt === null}>
          Stop
        </Button>
      </div>
    </div>
  );
}

const STEPS = [1, 5, 10];

function LatestValue() {
  const [step, setStep] = useState(1);
  const [total, setTotal] = useState(0);
  const latestStep = useLatestRef(step);

  // Started once. It reads the step of the moment, so choosing another one does not restart it.
  useEffect(() => {
    const timer = window.setInterval(() => setTotal((current) => current + latestStep.current), 1000);
    return () => window.clearInterval(timer);
  }, [latestStep]);

  return (
    <div className="max-w-md space-y-3 text-sm">
      <p>
        Total: <span className="font-mono tabular-nums">{total}</span>
      </p>
      <div className="flex gap-2" role="group" aria-label="Added each second">
        {STEPS.map((value) => (
          <Button
            key={value}
            size="sm"
            variant={value === step ? 'default' : 'outline'}
            aria-pressed={value === step}
            onClick={() => setStep(value)}
          >
            +{value}
          </Button>
        ))}
      </div>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/hooks',
  title: 'Timers',
  description: 'A clock that turns over on the minute, a counter that ticks each second, and a timestamp that re-renders as its relative label goes stale.',
  covers: ['useNow', 'useElapsedSeconds', 'useLiveTimestamp', 'useLatestRef'],
  stories: [
    { name: 'Live clocks', render: Timers },
    {
      name: 'Latest value in a timer',
      description: 'One interval runs all the time; `useLatestRef` lets it read the current step without starting again.',
      render: LatestValue,
    },
  ],
});
