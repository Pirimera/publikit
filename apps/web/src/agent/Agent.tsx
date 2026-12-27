import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Bot, Code2, Inbox, ListChecks, Play, RefreshCw, RotateCcw } from 'lucide-react';
import { Button, Input, NavItem, ScrollArea } from '@publikit/ui';
import {
  createPublikitAgent,
  type AgentHost,
  type AgentResult,
  type AgentSnapshot,
  type AgentState,
} from '@publikit/ui/agent';
import { KanbanBoardView, ListView } from '@publikit/views';
import { usePreviewEnv } from 'publikit-catalog';
import { copy, scenes, type Scene } from './copy';
import { example } from './example';

function State({ state }: { state: AgentState }) {
  const { locale } = usePreviewEnv();
  const t = copy[locale];
  return (
    <div className="min-w-0 space-y-2 text-sm">
      {state.total !== undefined && <div className="text-xs text-muted-foreground">{t.count(state.total)}</div>}
      {state.value !== undefined && (
        <div className="break-words font-medium">
          <bdi>{String(state.value) || '—'}</bdi>
        </div>
      )}
      {state.items?.map((item) => (
        <div key={item.id} className="flex flex-wrap items-center justify-between gap-1 border-b pb-2 last:border-0">
          <bdi>{item.label}</bdi>
          {item.group && (
            <span className="text-xs text-muted-foreground">
              {state.targets?.find((target) => target.id === item.group)?.label ??
                (item.group === 'done' ? t.done : t.todo)}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

function Session({ scene }: { scene: Scene }) {
  const { locale } = usePreviewEnv();
  const t = copy[locale];
  const sample = useMemo(() => example(scene, locale), [locale, scene]);
  const [value, setValue] = useState('');
  const [rows, setRows] = useState(sample.initial);
  const [page, setPage] = useState(0);
  const [agent, setAgent] = useState<AgentHost | null>(null);
  const [snapshot, setSnapshot] = useState<AgentSnapshot[]>([]);
  const [outcome, setOutcome] = useState<AgentResult | null>(null);
  const [busy, setBusy] = useState(false);
  const model = useRef({ value, rows, page });
  const target = useRef<HTMLElement | null>(null);
  const mount = useCallback(
    (el: HTMLDivElement | null) => {
      if (!el) return;
      const host = createPublikitAgent({ root: () => el, locale });
      setAgent(host);
      return () => host.dispose();
    },
    [locale],
  );
  useLayoutEffect(() => {
    model.current = { value, rows, page };
  }, [page, rows, value]);
  useLayoutEffect(() => {
    if (!agent) return;
    return agent.register(
      sample.surface(
        () => target.current,
        () => model.current,
      ),
    );
  }, [agent, sample]);
  useEffect(() => {
    if (!agent) return;
    const frame = requestAnimationFrame(() => setSnapshot(agent.client.snapshot()));
    return () => cancelAnimationFrame(frame);
  }, [agent, value, rows, page]);
  async function run() {
    if (!agent || busy) return;
    setBusy(true);
    const result = await agent.client.act(sample.request);
    setSnapshot(agent.client.snapshot());
    setOutcome(result);
    setBusy(false);
  }
  const filter = scene === 'filter';
  const list = sample.list(value);
  const board = scene === 'locked' || scene === 'board';
  return (
    <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-5">
        <section className="rounded-xl border bg-card p-4">
          <h3 className="mb-4 text-sm font-semibold">{t.screen}</h3>
          <div ref={mount}>
            {agent &&
              (board ? (
                <div
                  ref={(node) => {
                    target.current = node;
                  }}
                  className="h-72"
                  role="region"
                  aria-label={t.board}
                >
                  <KanbanBoardView
                    items={rows}
                    columns={sample.targets}
                    getItemColumnId={(item) => item.group}
                    getItemLabel={(item) => item.label}
                    sortField="position"
                    columnWidth="w-52"
                    emptyColumnMessage={t.empty}
                    onItemMove={
                      scene === 'board'
                        ? (id, to, index) => setRows((prev) => sample.move(prev, id, to, index ?? 0))
                        : undefined
                    }
                    renderItem={(item, state) => (
                      <Button
                        {...state.controlProps}
                        className="h-auto w-full justify-start whitespace-normal text-start"
                        variant="outline"
                      >
                        {item.label}
                      </Button>
                    )}
                  />
                </div>
              ) : scene === 'link' ? (
                <nav className="space-y-3" aria-label={t.nav}>
                  {t.pages.map((name, i) => (
                    <NavItem
                      key={name}
                      item={{ name, href: i ? '#tasks' : '#inbox', icon: i ? ListChecks : Inbox }}
                      badge={null}
                      classNames={{
                        item: 'flex items-center gap-3 rounded-lg border p-3 text-sm',
                        itemActive: 'bg-muted',
                        itemIcon: 'size-4',
                      }}
                      routingAdapter={{
                        isActive: () => page === i,
                        renderLink: ({ href, end: _end, onClick, ...props }) => (
                          <a
                            {...props}
                            href={href}
                            ref={
                              i
                                ? (node) => {
                                    target.current = node;
                                  }
                                : undefined
                            }
                            onClick={(event) => {
                              event.preventDefault();
                              onClick?.();
                              setPage(i);
                            }}
                          />
                        ),
                      }}
                    />
                  ))}
                </nav>
              ) : (
                <form className="space-y-4" onSubmit={(event) => event.preventDefault()}>
                  <label className="grid gap-2 text-sm font-medium">
                    {filter ? t.search : t.name}
                    <Input
                      aria-label={filter ? t.search : t.name}
                      ref={(node) => {
                        target.current = node;
                      }}
                      value={value}
                      onValueChange={setValue}
                    />
                  </label>
                  {filter ? (
                    <div className="h-52">
                      <ListView
                        items={list.items}
                        emptyMessage={t.empty}
                        renderItem={(item) => (
                          <div className="flex items-center gap-2 border-b p-3 text-sm">
                            <span className="size-2 rounded-full bg-primary/60" />
                            {item.label}
                          </div>
                        )}
                      />
                    </div>
                  ) : (
                    <label data-agent-secret="" className="grid gap-2 text-sm font-medium">
                      {t.private}
                      <Input
                        type="password"
                        autoComplete="off"
                        defaultValue="sample-private-code"
                        aria-label={t.private}
                      />
                    </label>
                  )}
                </form>
              ))}
          </div>
        </section>
        <section className="rounded-xl border bg-card p-4">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <Code2 className="size-4 text-primary" aria-hidden />
            {t.example}
          </h3>
          <pre dir="ltr" className="whitespace-pre-wrap break-all rounded-lg bg-muted p-3 text-xs leading-5">
            {JSON.stringify(sample.request, null, 2)}
          </pre>
          <Button className="mt-4" onClick={() => void run()} aria-disabled={busy}>
            <Play />
            {t.run}
          </Button>
        </section>
      </div>
      <aside className="min-w-0 space-y-5" aria-label={t.snapshot}>
        <section className="rounded-xl border bg-surface-1 p-4">
          <header className="mb-3 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <Bot className="size-4 text-primary" aria-hidden />
              {t.snapshot}
            </h3>
            <Button
              size="compact"
              variant="ghost"
              aria-label={t.refresh}
              onClick={() => setSnapshot(agent?.client.snapshot() ?? [])}
            >
              <RefreshCw />
            </Button>
          </header>
          {snapshot.map((item) => (
            <div key={item.id} className="space-y-3 rounded-lg border bg-card p-4">
              <div className="flex flex-wrap justify-between gap-2 text-sm font-semibold">
                <span>{item.label}</span>
                <code className="text-xs font-normal text-muted-foreground">{item.id}</code>
              </div>
              <State state={item} />
              <div className="flex flex-wrap items-center gap-2 border-t pt-3 text-xs text-muted-foreground">
                {t.actions}
                {item.actions.length ? (
                  item.actions.map((name) => (
                    <code key={name} className="rounded-md bg-primary/10 px-2 py-1 text-primary">
                      {name}
                    </code>
                  ))
                ) : (
                  <span>{t.none}</span>
                )}
              </div>
            </div>
          ))}
        </section>
        {outcome && (
          <section className="space-y-3 rounded-xl border bg-card p-4" aria-label={t.result}>
            <div className="flex items-center justify-between gap-2 text-sm font-semibold">
              {t.result}
              <span role="status" className="rounded-md bg-muted px-2 py-1 text-xs">
                {t.statuses[outcome.status]}
              </span>
            </div>
            {'before' in outcome && (
              <div className="grid min-w-0 items-start gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
                <div>
                  <h4 className="mb-2 text-xs text-muted-foreground">{t.before}</h4>
                  <State state={outcome.before} />
                </div>
                <ArrowRight className="hidden size-4 text-muted-foreground sm:block rtl:rotate-180" aria-hidden />
                <div>
                  <h4 className="mb-2 text-xs text-muted-foreground">{t.after}</h4>
                  <State state={outcome.after} />
                </div>
              </div>
            )}
          </section>
        )}
      </aside>
    </div>
  );
}

export default function Agent() {
  const { locale } = usePreviewEnv();
  const t = copy[locale];
  const [scene, setScene] = useState<Scene>('filter');
  const [version, setVersion] = useState(0);
  return (
    <ScrollArea className="h-full">
      <div className="mx-auto grid w-full max-w-6xl gap-5 p-4 sm:p-6 lg:p-8">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-semibold tracking-tight">{t.title}</h2>
          <span className="text-xs text-muted-foreground">{t.local}</span>
        </header>
        <div className="flex flex-wrap items-center gap-2">
          {scenes.map((name, i) => (
            <Button
              size="compact"
              variant={name === scene ? 'default' : 'outline'}
              key={name}
              aria-pressed={scene === name}
              onClick={() => setScene(name)}
            >
              {t.scenes[i]}
            </Button>
          ))}
          <Button variant="ghost" size="compact" className="ms-auto" onClick={() => setVersion((n) => n + 1)}>
            <RotateCcw />
            {t.reset}
          </Button>
        </div>
        <Session scene={scene} key={scene + version} />
      </div>
    </ScrollArea>
  );
}
