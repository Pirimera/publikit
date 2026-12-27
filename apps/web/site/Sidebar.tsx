import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Button, ScrollArea } from '@publikit/ui';
import {
  Accessibility, BookOpen, BookOpenText, Bot, Boxes, ChevronRight, ChevronsDownUp, ChevronsUpDown,
  Compass, LayoutGrid, Palette, Search, Sparkles, X,
} from 'lucide-react';
import { labels } from './content/website';
import type { Section } from './navigation';
import { route, type Language, type Page } from './routes';

const preference = 'publikit:nav-groups';
const position = 'publikit:nav-scroll';
function stored(key: string) {
  try { return sessionStorage.getItem(key); } catch { return null; }
}
function save(key: string, value: string) {
  try { sessionStorage.setItem(key, value); } catch { /* Navigation also works without storage. */ }
}

interface Props {
  sections: Section[];
  lang: Language;
  page: Page;
  demo: string;
  onNavigate?: () => void;
}

function subscribeHash(listener: () => void) {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
}

export function Shortcuts({ lang, page, demo, onNavigate, hash = '' }:
  Omit<Props, 'sections'> & { hash?: string }) {
  const w = labels(lang);
  const guides = [
    { target: 'docs', name: w.start, Icon: BookOpen },
    { target: 'docs', name: w.themeShort, Icon: Palette, anchor: '#theme' },
    { target: 'docs', name: w.accessShort, Icon: Accessibility, anchor: '#accessibility' },
    { target: 'agents', name: w.agents, Icon: Bot },
    { target: 'generative', name: w.generative, Icon: Sparkles },
    { target: 'docs', name: w.packages, Icon: Boxes, anchor: '#packages' },
    { target: 'docs', name: w.catalog, Icon: LayoutGrid, anchor: '#catalog' },
  ] as const;
  const tools = [
    { target: 'agent', name: w.agent, Icon: Bot },
    { target: 'generate', name: w.generate, Icon: Sparkles },
    { target: 'journal', name: w.journal, Icon: BookOpenText },
  ] as const;
  const sectionHash = hash.startsWith('#package-') ? '#packages' :
    ['#theme', '#accessibility', '#packages', '#catalog'].includes(hash) ? hash : '';
  return <>{[guides, tools].map(shortcuts => <div key={shortcuts[0].target} className="side-section">
    <div className="side-label">{shortcuts === guides ? w.sections : w.liveDemos}</div>
    {shortcuts.map(item => {
      const anchor = 'anchor' in item ? item.anchor : '';
      const selected = !demo && page === item.target && (page !== 'docs' || anchor === sectionHash);
      return <a key={item.target + anchor} href={route(lang, item.target) + anchor}
        aria-current={selected ? anchor ? 'location' : 'page' : undefined} onClick={onNavigate}>
        <item.Icon size={17} strokeWidth={1.7} aria-hidden />{item.name}
      </a>;
    })}
  </div>)}</>;
}

export default function Sidebar({ sections, lang, page, demo, onNavigate }: Props) {
  const w = labels(lang);
  const groups = sections.flatMap(section => section.groups);
  const activeGroup = groups.find(group => group.items.some(([id]) => id === demo))?.id;
  const [term, setTerm] = useState('');
  const filter = term.trim().toLowerCase();
  const [expanded, setExpanded] = useState<Set<string>>();
  const hash = useSyncExternalStore(subscribeHash, () => location.hash, () => '');
  const viewport = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const prefix = onNavigate ? 'mobile' : 'desktop';

  // Restore after the server HTML is hydrated, then reveal the selected link
  // inside the menu without moving the document to a different section.
  useLayoutEffect(() => {
    const saved = stored(preference);
    const frame = requestAnimationFrame(() => {
      const next = new Set(saved ? saved.split(',') : []);
      if (activeGroup) next.add(activeGroup);
      setExpanded(next);
    });
    return () => cancelAnimationFrame(frame);
  }, [activeGroup]);
  const restored = expanded !== undefined;
  useLayoutEffect(() => {
    const view = viewport.current;
    if (!view || !restored) return;
    view.scrollTop = filter ? 0 : Number(stored(position));
    if (filter) return;
    const bounds = view.getBoundingClientRect();
    const selected = view.querySelector('[aria-current]')?.getBoundingClientRect();
    if (selected && (selected.top < bounds.top || selected.bottom > bounds.bottom)) {
      view.scrollTop += selected.top - bounds.top - bounds.height / 3;
    }
    const remember = () => save(position, String(view.scrollTop));
    view.addEventListener('scroll', remember);
    return () => view.removeEventListener('scroll', remember);
  }, [restored, filter, hash]);

  const open = expanded ?? new Set(activeGroup ? [activeGroup] : []);
  function change(next: Set<string>) {
    setExpanded(next);
    save(preference, [...next].join(','));
  }
  const allOpen = groups.every(group => open.has(group.id));
  const visible = filter ? sections.map(section => ({
    ...section, groups: section.groups.map(group => ({
      ...group, items: group.items.filter(([id, title]) =>
        [title, id, group.label].some(text => text.toLowerCase().includes(filter) ||
          text.toLocaleLowerCase(lang).includes(term.trim().toLocaleLowerCase(lang)))),
    })).filter(group => group.items.length),
  })).filter(section => section.groups.length) : sections;
  return <nav className="side-menu" aria-label={w.docs}>
    <div className="side-filter">
      <div className="side-field">
        <Search size={16} aria-hidden />
        <input ref={input} type="search" autoComplete="off" aria-label={w.sidebarSearch} placeholder={w.sidebarSearch}
          value={term} onChange={e => setTerm(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Escape' && term) { e.preventDefault(); e.stopPropagation(); setTerm(''); }
            if (e.key === 'Enter' && !e.nativeEvent.isComposing && filter) {
              viewport.current?.querySelector<HTMLAnchorElement>('.side-leaves a')?.click();
            }
          }} />
        {term && <button type="button" aria-label={w.reset} onClick={() => { setTerm(''); input.current?.focus(); }}>
          <X size={14} aria-hidden />
        </button>}
      </div>
      {!filter && <Button className="side-expand" variant="ghost" size="icon-sm" aria-label={allOpen ? w.collapse : w.expand}
        title={allOpen ? w.collapse : w.expand} onClick={() => change(new Set(allOpen ? [] : groups.map(g => g.id)))}>
        {allOpen ? <ChevronsDownUp /> : <ChevronsUpDown />}
      </Button>}
    </div>
    <ScrollArea viewportRef={viewport} className="side-scroll" fade={false}>
      <div className="side-list">
        {!filter && <Shortcuts {...{ lang, page, demo, onNavigate, hash }} />}
        {!visible.length && <p role="status" className="side-empty"><Compass size={21} aria-hidden />{w.noMatch}</p>}
        {visible.map(section => <div className="side-section" key={section.title}>
          <div className="side-label">{section.title}</div>
          {section.groups.map(group => {
            const expandedGroup = !!filter || open.has(group.id);
            const key = prefix + '-group-' + group.id;
            return <div className="side-group" key={group.id} data-group={group.id}>
              {filter ? <div className="side-match">{group.label}</div> :
                <button className="side-disclosure" aria-expanded={expandedGroup} aria-controls={key}
                  onClick={() => {
                    const next = new Set(open);
                    if (next.has(group.id)) next.delete(group.id);
                    else next.add(group.id);
                    change(next);
                  }}>
                  {group.label}<ChevronRight size={15} aria-hidden />
                </button>}
              <div id={key} className="side-leaves" hidden={!expandedGroup}>
                {group.items.map(([id, title]) =>
                  <a key={id} href={route(lang, 'docs', id)} aria-current={demo === id ? 'page' : undefined}
                    onClick={onNavigate}><bdi>{title}</bdi></a>)}
              </div>
            </div>;
          })}
        </div>)}
      </div>
    </ScrollArea>
  </nav>;
}
