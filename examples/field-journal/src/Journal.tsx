import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Bot, ChevronRight, FolderSync, Search, Sparkles } from 'lucide-react';
import { Button, DrawerSection, ExpandableDrawer, Input } from '@publikit/ui';
import { createPublikitAgent, type AgentHost, type AgentSnapshot } from '@publikit/ui/agent';
import { ListView } from '@publikit/views';
import { collection, copy, type Essay, type Locale } from './copy';
import { Cover } from './Cover';
import { Report } from './report';
import './journal.css';

function filter(records: Essay[], query: string, locale: Locale) {
  const term = query.trim().toLocaleLowerCase(locale);
  return records.filter((row) => row.label.toLocaleLowerCase(locale).includes(term));
}

function project(rows: Essay[], value: string) {
  return { value, total: rows.length, items: rows.map(({ id, label }) => ({ id, label })), page: 1, hasMore: false };
}

function Desk({ locale, session }: { locale: Locale; session: number }) {
  const studio = session % 2 === 1;
  const t = copy[locale];
  const format = new Intl.NumberFormat(locale).format;
  const records = useMemo(() => collection(locale, studio), [locale, studio]);
  const [{ value, revision }, setQuery] = useState({ value: '', revision: 0 });
  const rows = useMemo(() => filter(records, value, locale), [records, value, locale]);
  const [active, setActive] = useState<Essay>();
  const [open, setOpen] = useState(false);
  const [host, setHost] = useState<AgentHost | null>(null);
  const [snapshot, setSnapshot] = useState<AgentSnapshot[]>([]);
  const refresh = useCallback(() => {
    if (host) setSnapshot(host.client.snapshot());
  }, [host]);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const target = useRef<HTMLInputElement>(null);
  const committed = useRef(project(rows, value));
  const mount = useCallback(
    (el: HTMLDivElement | null) => {
      if (!el) return;
      const agent = createPublikitAgent({ root: () => el, locale });
      setHost(agent);
      return () => agent.dispose();
    },
    [locale],
  );
  useLayoutEffect(() => {
    committed.current = project(rows, value);
  }, [rows, value]);
  useLayoutEffect(
    () =>
      host?.register({
        id: 'essays',
        kind: 'list',
        label: t.search,
        sdk: 'input',
        element: () => target.current,
        read: () => committed.current,
        actions: {
          setValue: {
            prepare: (_, args) => {
              const [next] = args;
              if (args.length !== 1 || typeof next !== 'string' || next.length > 80) return null;
              return { expected: project(filter(records, next, locale), next) };
            },
          },
        },
      }),
    [host, t, records, locale],
  );
  useEffect(() => {
    if (!host) return;
    const frame = requestAnimationFrame(() => setSnapshot(host.client.snapshot()));
    return () => cancelAnimationFrame(frame);
  }, [host, rows, open]);
  async function search(next: string) {
    if (!host || busy) return;
    setBusy(true);
    const outcome = await host.client.act({ id: 'essays', action: 'setValue', args: [next] });
    setStatus(outcome.status);
    setSnapshot(host.client.snapshot());
    setBusy(false);
  }
  const state = snapshot.find((item) => item.id === 'essays');
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.18fr)_minmax(0,1fr)] lg:gap-8">
      <section aria-labelledby="reading-heading" className="min-w-0 space-y-4">
        <div className="flex min-h-9 items-center justify-between gap-2">
          <h2 id="reading-heading" className="text-lg font-semibold tracking-tight">
            {t.library}
          </h2>
          <span aria-live="polite" className="text-sm tabular-nums text-muted-foreground">
            {format(rows.length)} / {format(records.length)}
          </span>
        </div>
        <div className="overflow-hidden rounded-xl border bg-card">
          <div ref={mount} className="p-4">
            {host && (
              <div className="relative">
                <Search
                  className="pointer-events-none absolute start-3 top-3 size-4 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  ref={target}
                  maxLength={80}
                  className="ps-9"
                  placeholder={t.search}
                  aria-label={t.search}
                  value={value}
                  onValueChange={(next) => {
                    setStatus('');
                    setQuery((prev) => (prev.value === next ? prev : { value: next, revision: prev.revision + 1 }));
                  }}
                />
              </div>
            )}
          </div>
          <div role="group" aria-label={t.agent} className="flex flex-wrap items-center gap-2 border-b px-4 pb-4">
            <span className="me-1 inline-flex w-full items-center gap-1.5 text-sm font-medium sm:w-auto">
              <Bot className="size-4 text-primary" aria-hidden />
              {t.agent}
            </span>
            {(studio ? t.titles.slice(6) : t.filters).map((word) => (
              <Button
                variant="outline"
                className="transition-shadow aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:text-accent-foreground"
                size="sm"
                key={word}
                aria-pressed={value === word}
                aria-disabled={busy}
                onClick={() => search(word)}
              >
                {word}
              </Button>
            ))}
            <Button size="sm" variant="ghost" aria-disabled={busy} onClick={() => search('')}>
              {t.reset}
            </Button>
          </div>
          <div style={{ height: Math.max(140, rows.length * 82 + 48) }} data-journal-rows="">
            <ListView
              items={rows}
              emptyMessage={t.empty}
              selectedItemId={open ? active?.id : undefined}
              onItemSelect={(item) => {
                setActive(item);
                setOpen(true);
              }}
              renderItem={(item, state) => (
                <Button
                  variant="ghost"
                  className="h-[74px] w-full justify-start gap-3 whitespace-normal rounded-lg px-2 text-start"
                  {...state.controlProps}
                  onClick={state.onSelect}
                >
                  <Cover index={item.index} />
                  <span className="grid min-w-0 flex-1 gap-1">
                    <bdi className="line-clamp-2 text-[15px] font-semibold leading-snug">{item.label}</bdi>
                    <span className="flex gap-2 text-xs text-muted-foreground">
                      <bdi>{item.id}</bdi> · {format(item.minutes)} {t.minutes}
                    </span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" aria-hidden />
                </Button>
              )}
            />
          </div>
        </div>
        <details
          className="rounded-xl border bg-card text-sm"
          data-agent-outcome={status}
          data-grants={snapshot.flatMap((s) => s.actions.map((action) => s.id + '.' + action)).join(',')}
        >
          <summary className="cursor-pointer rounded-xl p-4 font-medium">
            {t.snapshot} · {format(state?.total ?? 0)}
          </summary>
          <div className="space-y-2 px-4 pb-4">
            <p className="text-xs text-muted-foreground">{t.access}</p>
            {state?.items?.map((item) => (
              <div key={item.id} className="flex gap-3">
                <bdi className="font-mono">{item.id}</bdi>
                <bdi>{item.label}</bdi>
              </div>
            ))}
          </div>
        </details>
        {['stale', 'failed', 'denied'].includes(status) && <p role="alert">{t.failed}</p>}
        <ExpandableDrawer
          title={active?.label ?? t.detail}
          open={open}
          onOpenChange={setOpen}
          storageKey="field-journal"
          labels={t}
        >
          <DrawerSection title={t.detail}>
            <p>{active?.note}</p>
          </DrawerSection>
        </ExpandableDrawer>
      </section>
      <Report onSettled={refresh} rows={rows} revision={revision} session={session} locale={locale} />
    </div>
  );
}

/** `heading`: the level of the name; `h2` inside a page with a title of its own. */
export function Journal({ locale, heading: Heading = 'h1' }: { locale: Locale; heading?: 'h1' | 'h2' }) {
  const [session, switchSession] = useState(0);
  const t = copy[locale];
  return (
    <div className="field-journal mx-auto w-full max-w-[1160px] px-4 py-6 text-foreground sm:px-8 sm:py-10">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b pb-6">
        <div className="flex items-center gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
            <BookOpen className="size-6" aria-hidden />
          </span>
          <div>
            <Heading className="text-2xl font-semibold tracking-tight">{t.name}</Heading>
            <p className="text-sm text-muted-foreground">{session % 2 ? t.studio : t.travel}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Sparkles className="size-4 text-primary" aria-hidden />
            {t.replay}
          </span>
          <Button size="sm" variant="outline" onClick={() => switchSession((prev) => prev + 1)}>
            <FolderSync aria-hidden />
            {t.session}
          </Button>
        </div>
      </header>
      <Desk key={locale + session} locale={locale} session={session} />
    </div>
  );
}
