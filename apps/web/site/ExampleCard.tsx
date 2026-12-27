import { Suspense, use, useEffect, useRef, useState } from 'react';
import { Button, ScrollArea } from '@publikit/ui';
import { ExternalLink, Code2 } from 'lucide-react';
import { frameUrl, PreviewEnvContext, type PreviewEnv } from 'publikit-catalog/env';
import { findDemo } from 'publikit-catalog/registry';
import { loadDemo } from '../src/frame/load-demo';
import { StoryBoundary } from '../src/frame/StoryBoundary';
import type { Copy } from './content/en';
import { labels } from './content/website';
import { PreviewFrame, PreviewPanes } from './PreviewPanes';
import { usePreview } from './preview';
import type { Language } from './routes';
import type { Example } from './catalog';
import Source, { type SourceLabels } from './Source';

interface Props {
  example: Pick<Example, 'id' | 'demo' | 'story' | 'files'>;
  lang: Language;
  t: SourceLabels & Pick<Copy, 'hide' | 'show'>;
}

function Preview({ example, lang }: Pick<Props, 'example' | 'lang'>) {
  const { screen, env, settings } = usePreview(lang);
  const [started, setStarted] = useState(false);
  const ref = findDemo(example.demo);
  if (!ref) throw new Error('Unknown demo ' + example.demo);
  const demo = use(loadDemo(ref));
  const story = demo.stories.find(row => row.name === example.story);
  if (!story) throw new Error('Missing story ' + example.id);
  const Render = story.render;
  const fills = story.height !== undefined;
  const waiting = story.onDemand && !started;
  const classes = ['doc-sample bg-background text-foreground', fills && 'doc-fill', story.fixed && 'doc-fixed', waiting && 'doc-start'];
  // Popups render where they are declared, so they take the language and direction from this box.
  const inline = (pane: PreviewEnv) => <PreviewEnvContext.Provider value={pane}>
    <ScrollArea orientation="horizontal" fade={false} className="doc-viewport bg-background">
      <div className={classes.filter(Boolean).join(' ')} lang={pane.locale} dir={pane.dir} style={{ height: story.height }}>
        {waiting ? <Button variant="outline" onClick={() => setStarted(true)}>{labels(lang).showExample}</Button> : <Render />}
      </div>
    </ScrollArea>
  </PreviewEnvContext.Provider>;
  if (settings.compare === 'off' && !screen.width) return inline(env);
  return <PreviewPanes lang={lang}>{(pane, _, framed) => framed
    ? <PreviewFrame id={example.demo} story={story.name} title={story.name} env={pane}
        inset={screen.safeAreaBottom} height={fills ? screen.height ?? story.height : undefined} />
    : inline(pane)
  }</PreviewPanes>;
}
export default function ExampleCard({ example, lang, t }: Props) {
  const [code, setCode] = useState(false);
  const [ready, setReady] = useState(false);
  const preview = useRef<HTMLDivElement>(null);
  const w = labels(lang);
  const { env, screen, available } = usePreview(lang);
  const loading = <p className="doc-loading">{w.load}</p>;
  useEffect(() => {
    // Mount once when nearby. Scrolling back and opening the code preserve form state.
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setReady(true);
        observer.disconnect();
      }
    }, { rootMargin: '480px' });
    if (preview.current) observer.observe(preview.current);
    return () => observer.disconnect();
  }, []);
  return <div className="doc-card">
    <div className="doc-preview" ref={preview}>
      {ready ? <StoryBoundary story={example.story}>
        <Suspense fallback={loading}><Preview example={example} lang={lang} /></Suspense>
      </StoryBoundary> : loading}
    </div>
    <div className="doc-actions">
      <Button size="sm" variant="ghost" disabled={!available} aria-expanded={code} aria-controls={'code-' + example.id}
        onClick={() => setCode(!code)}><Code2 />{code ? t.hide : t.show}</Button>
      <a className="text-link" aria-label={w.open} title={w.open} target="_blank" rel="noreferrer"
        href={frameUrl(example.demo, env, example.story, screen.safeAreaBottom)}><ExternalLink size={16} aria-hidden /></a>
    </div>
    <div id={'code-' + example.id} hidden={!code}>
      {code && <Source example={example} lang={lang} t={t} />}
    </div>
  </div>;
}
