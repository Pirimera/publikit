import { ArrowUpRight, ExternalLink } from 'lucide-react';
import { frameUrl } from 'publikit-catalog/env';
import { Tool, type ToolId } from '../src/frame/Tool';
import { labels } from './content/website';
import { route, type Language } from './routes';
import { usePreview } from './preview';
import { PreviewFrame, PreviewPanes } from './PreviewPanes';

interface Props { lang: Language; id: ToolId; title: string }

export default function ToolExample({ lang, id, title }: Props) {
  const w = labels(lang);
  const { env, screen, available } = usePreview(lang);
  const guide = id === 'agent' ? 'agents' : id === 'generate' ? 'generative' : 'docs';
  const loading = <p className="doc-loading">{w.load}</p>;
  return <div className="tool-example">
    <PreviewPanes lang={lang}>{(pane, _, framed) => framed
      ? <PreviewFrame id={id} title={title} env={pane} inset={screen.safeAreaBottom} height={screen.height ?? 780} />
      : <div className="doc-tool bg-background text-foreground" lang={pane.locale} dir={pane.dir}>
          {available ? <Tool id={id} env={pane} fallback={loading} heading="h2" /> : loading}
        </div>
    }</PreviewPanes>
    <div className="lab-links">
      <a className="text-link" href={route(lang, guide)}>{w.guide}<ArrowUpRight size={16} aria-hidden /></a>
      <a href={frameUrl(id, env, undefined, screen.safeAreaBottom)} target="_blank" rel="noreferrer" className="text-link">
        {w.open}<ExternalLink size={16} aria-hidden />
      </a>
    </div>
  </div>;
}
