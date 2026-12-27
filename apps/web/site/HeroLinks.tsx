import { ArrowRight, LayoutGrid } from 'lucide-react';
import { useQuery } from './calendar';
import type { Language } from './routes';
import { calendarId, route } from './routes';

export default function HeroLinks({ lang, docs, browse }: { lang: Language; docs: string; browse: string }) {
  const search = useQuery();
  const selected = new URLSearchParams(search).has('example');
  const target = selected ? route(lang, 'docs', calendarId) + search : route(lang, 'docs');
  return <div className="calls">
    <a className="cta primary" href={target}>{docs} <ArrowRight size={18} aria-hidden /></a>
    <a className="cta secondary" href={route(lang, 'docs') + '#catalog'}><LayoutGrid size={16} aria-hidden />{browse}</a>
  </div>;
}
