import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Button, Calendar, ScrollArea, UiLabelsProvider } from '@publikit/ui';
import { Check, Code2, Copy, Link2, RotateCcw, Sparkles } from 'lucide-react';
import { highlight } from 'sugar-high';
import type { Copy as Text } from './content/en';
import { changeSelection, initial, parseSelection, selected, snippet, useQuery, weekInMonth, type Selection } from './calendar';
import { en } from './content/en';
import { tr } from './content/tr';
import { ar } from './content/ar';
import { PreviewPanes } from './PreviewPanes';
import { usePreview } from './preview';
import type { PreviewEnv } from 'publikit-catalog/env';
import { modes, type Language, type Page } from './routes';

function Pointer({ label, agent }: { label: string; agent?: boolean }) {
  return <div className={'pointer ' + (agent ? 'robot' : 'person')} aria-hidden>
    <svg width="30" height="32" viewBox="0 0 30 32">
      <path d="M2 2.8Q1 0 4 1.5L27 13.8Q30 15.3 26.7 16.1L16 18.2L11.7 29Q10.4 32 9.4 29Z"
        fill="currentColor" stroke="var(--panel)" strokeWidth="2" strokeLinejoin="round"/>
    </svg>
    <span>{agent && <Sparkles size={14} fill="currentColor" />}{label}</span>
  </div>;
}

export type CopyLabels = Pick<Text, 'copy' | 'copied' | 'copyLink' | 'linkCopied' | 'copyError'>;

export function CopyAction({ t, code }: { t: CopyLabels; code?: string }) {
  const [feedback, setFeedback] = useState<'done' | 'error'>();
  useEffect(() => {
    if (!feedback) return;
    const id = window.setTimeout(() => setFeedback(undefined), 3500);
    return () => clearTimeout(id);
  }, [feedback]);
  return <>
    <Button variant="ghost" size="sm" className="copy-action" title={code ? t.copy : t.copyLink} onClick={async () => {
      try {
        await navigator.clipboard.writeText(code ?? location.href);
        setFeedback('done');
      } catch { setFeedback('error'); }
    }}>
      {feedback === 'done' ? <Check /> : code ? <Copy /> : <Link2 />}
      <span aria-live="polite">{feedback === 'done' ? (code ? t.copied : t.linkCopied) : (code ? t.copy : t.copyLink)}</span>
    </Button>
    {feedback === 'error' && <div role="alert" className="copy-warning">{t.copyError}
      {!code && <input readOnly aria-label={t.copyLink} value={location.href} onFocus={(e) => e.currentTarget.select()} />}
    </div>}
  </>;
}

type LabProps = { lang: Language; page: Page; t: Text; storyIds?: string[] };

export default function CalendarLab({ lang, page, t, storyIds }: LabProps) {
  const home = page === 'home';
  const { env } = usePreview(lang);
  const search = useQuery();
  // A catalog link selects a section of the reference, not a calendar mode.
  const story = storyIds?.includes(new URLSearchParams(search).get('example') ?? '');
  const parsed = parseSelection(story ? '' : search);
  const current = parsed ?? initial();
  const { mode, month, dates } = current;
  const [codeOpen, setCodeOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const region = useRef<HTMLDivElement>(null);
  const committed = useRef(current);
  const pending = useRef<AbortController | null>(null);
  useLayoutEffect(() => { committed.current = current; });
  useEffect(() => () => pending.current?.abort(), []);
  useEffect(() => {
    const clear = () => setMessage('');
    window.addEventListener('popstate', clear);
    return () => window.removeEventListener('popstate', clear);
  }, []);

  function change(patch: Partial<Selection>) {
    setMessage('');
    changeSelection({ ...(parseSelection(location.search) ?? initial()), ...patch });
  }

  async function runAgent() {
    if (pending.current || !region.current) return;
    const controller = new AbortController();
    const requested = location.search;
    pending.current = controller;
    setBusy(true);
    setMessage('');
    try {
      const { createPublikitAgent } = await import('@publikit/ui/agent');
      if (controller.signal.aborted || location.search !== requested) return;
      const host = createPublikitAgent({ root: () => region.current, locale: lang });
      try {
        host.register({
          id: 'calendar.week',
          label: t.testAgent,
          kind: 'calendar',
          element: () => region.current,
          read: () => committed.current.mode === 'range' ? { value: committed.current.dates } : null,
          actions: {
            selectWeek: {
              prepare: (_, args) => {
                if (args.length) return null;
                const next = weekInMonth(committed.current);
                return { expected: { value: next }, run: (signal) => {
                  if (!signal.aborted) change({ dates: next });
                } };
              },
            },
          },
        });
        const result = await host.client.act({ id: 'calendar.week', action: 'selectWeek' }, controller.signal);
        if (!controller.signal.aborted) setMessage(result.status === 'applied' ? t.agentDone : t.failed);
      } finally { host.dispose(); }
    } catch {
      if (!controller.signal.aborted) setMessage(t.failed);
    } finally {
      pending.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  const code = snippet(current, env.locale, { en, tr, ar }[env.locale], env.dir);
  function sample(pane: PreviewEnv, index: number) {
    const copy = { en, tr, ar }[pane.locale];
    return <div className="sample" dir={pane.dir} lang={pane.locale}>
      <div className="date-sheet">
        <div ref={index === 0 ? region : undefined} className="date-grid">
          <UiLabelsProvider labels={{ previousMonth: copy.previousMonth, nextMonth: copy.nextMonth }}>
            <Calendar key={mode} className="site-calendar" mode={mode} locale={pane.locale} dir={pane.dir} weekStartsOn={0}
              weekdayFormat="short" aria-label={copy.calendarTitle} month={month}
              onMonthChange={(next) => change({ month: next })}
              value={selected(current)}
              onValueChange={(next) => change({ dates: Array.isArray(next) ? next : next ? [next] : [] })} />
          </UiLabelsProvider>
        </div>
        {mode === 'range' && <div className="date-action">
          <Button className="run" variant="ghost" onClick={runAgent} disabled={busy}>
            <Sparkles />{busy ? copy.pending : copy.testAgent}
          </Button>
          <Button size="icon-sm" variant="ghost" aria-label={copy.reset}
            onClick={() => { changeSelection(initial(mode)); setMessage(''); }}><RotateCcw /></Button>
        </div>}
      </div>
      {home && <><Pointer label={t.you} /><Pointer label={t.agent} agent /></>}
      <div role="status" className="verification">{message}</div>
    </div>;
  }
  if (home) return sample({ locale: lang, dir: lang === 'ar' ? 'rtl' : 'ltr', theme: env.theme }, 0);

  return (
    <section className="lab" aria-label={t.live}>
      {!parsed && <div className="invalid" role="alert">{t.wrong}
        <Button size="sm" variant="outline" onClick={() => changeSelection(initial())}>{t.recover}</Button>
      </div>}
      <div className="controls">
        <div className="modes" role="group" aria-label={t.mode}>
          {modes.map((key) => <Button key={key} size="sm" variant="ghost" aria-pressed={key === mode}
            onClick={() => {
              if (key !== mode) {
                setMessage('');
                changeSelection(initial(key), true);
              }
            }}>{t[key]}</Button>)}
        </div>
        <div className="controls-right">
          <Button variant="ghost" size="sm" aria-expanded={codeOpen} onClick={() => setCodeOpen(!codeOpen)}>
            <Code2 />{codeOpen ? t.hide : t.show}
          </Button>
          <CopyAction t={t} />
        </div>
      </div>
      <div className="panes">
        <PreviewPanes lang={lang}>{(pane, i) =>
          <div className={'canvas preview-' + pane.theme}>{sample(pane, i)}</div>
        }</PreviewPanes>
        <div className="selection">
            <span>{t.dates}</span>
            <output dir="ltr">{dates.length ? dates.join(mode === 'range' ? ' → ' : ', ') : t.none}</output>
        </div>
        {codeOpen && <section className="source" aria-label={t.usage}>
          <div className="source-tools"><span dir="ltr"><Code2 size={16} aria-hidden/> Example.tsx</span>
            <CopyAction key={code} t={t} code={code} />
          </div>
          <ScrollArea orientation="both" className="max-h-[31rem]">
            <pre dir="ltr" aria-label={t.syntax}><code dangerouslySetInnerHTML={{ __html: highlight(code) }} /></pre>
          </ScrollArea>
        </section>}
      </div>

    </section>
  );
}
