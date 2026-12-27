import { useEffect, useRef, type ReactNode } from 'react';
import { ScrollArea } from '@publikit/ui';
import { frameUrl, type PreviewEnv } from 'publikit-catalog/env';
import { labels } from './content/website';
import type { Language } from './routes';
import { usePreview } from './preview';

interface Props {
  lang: Language;
  /** `framed`: this pane needs a document of its own. */
  children: (env: PreviewEnv, index: number, framed: boolean) => ReactNode;
}

export function PreviewPanes({ lang, children }: Props) {
  const { panes, settings, screen, env: page } = usePreview(lang);
  const w = labels(lang);
  return <div className="preview-layout" data-screen={screen.id}>
    <div className={panes.length > 1 ? 'preview-panes paired' : 'preview-panes'}>
      {panes.map(({ env, label }, index) => {
        // Media queries need a real viewport. In a comparison the same content is there twice, and one
        // document cannot hold its element IDs twice: the side that differs from the page gets a frame.
        const framed = Boolean(screen.width) || env.theme !== page.theme || env.dir !== page.dir;
        const content = children(env, index, framed);
        return <div key={index} className="preview-pane">
          {label && <strong>{settings.compare === 'theme' ? w[env.theme] : label}</strong>}
          {screen.width ? <ScrollArea orientation="horizontal" fade={false}>
            <div style={{ width: screen.width, marginInline: 'auto' }}>{content}</div>
          </ScrollArea> : content}
        </div>;
      })}
    </div>
  </div>;
}

interface FrameProps {
  env: PreviewEnv;
  id: string;
  title: string;
  story?: string;
  height?: number;
  inset: number;
}

// Ordinary examples follow their content height. Full-height stories keep the
// height declared in the catalog.
export function PreviewFrame({ env, id, story, title, height, inset }: FrameProps) {
  const ref = useRef<HTMLIFrameElement>(null);
  const url = frameUrl(id, env, story, inset);
  const src = height ? url : url.replace('?', '?embed=1&');
  useEffect(() => {
    const frame = ref.current;
    if (!frame || height) return;
    let observer: ResizeObserver | undefined;
    let pending = 0;
    function observe() {
      const doc = frame?.contentDocument;
      if (!doc || !frame) return;
      const root = doc.getElementById('root');
      if (!root) return;
      observer?.disconnect();
      cancelAnimationFrame(pending);
      observer = new ResizeObserver(([entry]) => {
        // Commit outside the observer cycle. A new viewport size can reflow the story.
        const next = Math.max(110, Math.ceil(entry.contentRect.height)) + 'px';
        cancelAnimationFrame(pending);
        if (frame.style.height !== next) {
          pending = requestAnimationFrame(() => { frame.style.height = next; });
        }
      });
      observer.observe(root);
    }
    frame.addEventListener('load', observe);
    observe();
    return () => {
      frame.removeEventListener('load', observe);
      cancelAnimationFrame(pending);
      observer?.disconnect();
    };
  }, [height]);
  return <iframe className="preview-frame" ref={ref} loading="lazy" title={title} src={src} height={height} />;
}
