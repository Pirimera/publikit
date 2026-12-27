import { useEffect, useRef, useState } from 'react';
import { Button, Dialog, DialogContent, DialogTitle, Drawer, DrawerContent, DrawerTitle, Input, ScrollArea } from '@publikit/ui';
import { ArrowUpRight, ChevronDown, Globe2, Menu, Moon, PanelLeftClose, PanelLeftOpen, Search, Sun } from 'lucide-react';
import light from '../../../brand/svg/publikit-logo-horizontal-light.svg?url';
import dark from '../../../brand/svg/publikit-logo-horizontal-dark.svg?url';
import PreviewControls from './PreviewControls';
import Sidebar, { Shortcuts } from './Sidebar';
import type { Section } from './navigation';
import type { Copy } from './content/en';
import { useQuery } from './calendar';
import { labels } from './content/website';
import { calendarId, languages, modes, route, type Language, type Page } from './routes';

interface SearchItem {
  id: string;
  title: string;
  summaries: { tr: string; ar: string };
  names: string[];
  entry: string;
  stories: [string, string][];
}

export default function Header({ lang, page, demo, t, sections }: { sections: Section[]; lang: Language; page: Page; demo: string; t: Copy }) {
  const w = labels(lang);
  const active = page === 'home' ? 'home' : 'docs';
  const [collapsed, setCollapsed] = useState(false);
  const [index, setIndex] = useState<SearchItem[]>();
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [term, setTerm] = useState('');
  const search = useRef<HTMLButtonElement>(null);
  const mobileNav = useRef<HTMLButtonElement>(null);
  const current = useQuery();
  useEffect(() => {
    function keys(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setMenu(false);
        setOpen(true);
      }
    }
    const desktop = matchMedia('(width > 900px)');
    const closeDrawer = () => { if (desktop.matches) setMenu(false); };
    desktop.addEventListener('change', closeDrawer);
    document.addEventListener('keydown', keys);
    return () => {
      desktop.removeEventListener('change', closeDrawer);
      document.removeEventListener('keydown', keys);
    };
  }, []);

  useEffect(() => {
    if (!open || index) return;
    const controller = new AbortController();
    fetch('/search.json', { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw Error();
        return res.json();
      })
      .then((entries) => { setIndex(entries); setFailed(false); })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [index, open]);

  const selectedMode = new URLSearchParams(current).get('example');
  const query = term.trim().toLocaleLowerCase(lang);
  const matches = (text: string) => text.toLocaleLowerCase(lang).includes(query) || text.toLowerCase().includes(term.trim().toLowerCase());
  const results = [
    ...(['docs', 'agents', 'generative', 'agent', 'generate', 'journal'] as const)
      .map(key => ({ name: w[key], url: route(lang, key) })),
    { name: 'Calendar · ' + t.calendar + ' · ' + t.props, url: route(lang, 'docs', calendarId) + '#api' },
    ...modes.map(mode => ({ name: 'Calendar · ' + w.interactive + ' · ' + t[mode],
      url: route(lang, 'docs', calendarId) + (selectedMode === mode ? current : '?example=' + mode) })),
    { name: t.setup + ' · Tailwind CSS', url: route(lang, 'docs') + '#setup' },
  ].filter(item => matches(item.name));
  if (query && index) {
    const ranked = index.filter(item => matches(item.title + ' ' + item.entry + ' ' + item.id + ' ' + item.names.join(' ') + (lang === 'en' ? '' : ' ' + item.summaries[lang])))
      .sort((a, b) => Number(matches(b.title)) - Number(matches(a.title)) || a.title.length - b.title.length);
    for (const item of ranked.slice(0, 10)) {
      const args = item.id === demo ? current : '';
      const name = item.names.find(value => matches(value)) ?? item.title;
      const anchor = item.names.includes(name) ? '#api-' + name : '';
      results.push({ name: name + ' · ' + t.docs, url: route(lang, 'docs', item.id) + args + anchor });
    }
    for (const item of index) {
      for (const [id, story] of item.stories) {
        if (results.length < 24 && matches(item.title + ' ' + story + ' ' + id)) {
          results.push({ name: item.title + ' · ' + story, url: route(lang, 'docs', item.id) + '#' + id });
        }
      }
    }
  }
  function closeSearch() {
    setOpen(false);
    setTerm('');
  }
  const sidebar = active !== 'home' && { lang, page, demo, sections } as const;
  const links = (['home','docs'] as const).map(key =>
    <a key={key} href={route(lang, key)} aria-current={active === key ? 'page' : undefined}
      onClick={() => setMenu(false)}>{t[key]}</a>);
  return <>
    <header className="mast">
      <div className="wrap topbar">
        <Button ref={mobileNav} variant="ghost" size="icon" className="tool hamburger" aria-label={t.menu}
          aria-expanded={menu} aria-haspopup="dialog" onClick={() => setMenu(true)}><Menu /></Button>
        <div className="identity">
          <a href={route(lang, 'home')} className="brand" aria-label="Publikit">
            <img src={light} alt="" className="dark:hidden" />
            <img src={dark} alt="" className="hidden dark:block" />
          </a>
          {sidebar && <Button variant="ghost" size="icon-sm" className="toggle-side"
            aria-label={collapsed ? w.showMenu : w.hideMenu} title={collapsed ? w.showMenu : w.hideMenu}
            aria-controls="desktop-side" aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}>
            {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
          </Button>}
        </div>
        <nav id="navigation" className="links" aria-label={t.menu}>{links}</nav>
        <div className="tools">
          <Button ref={search} aria-keyshortcuts="Control+k Meta+k" variant="ghost" className="find" onClick={() => { setMenu(false); setOpen(true); }}>
            <Search /><span>{t.search}</span><kbd dir="ltr">Ctrl K</kbd>
          </Button>
          {sidebar && <PreviewControls lang={lang} />}
          <label className="locale">
            <Globe2 size={17} aria-hidden /><span>{lang.toUpperCase()}</span><ChevronDown size={13} aria-hidden />
            <select aria-label={t.language} value={lang} onChange={(event) => {
              location.href = route(event.target.value as Language, page, demo) + location.search + location.hash;
            }}>
              {languages.map((key) => <option key={key} value={key} lang={key}>
                {{ en: 'English', tr: 'Türkçe', ar: 'العربية' }[key]}
              </option>)}
            </select>
          </label>
          <Button variant="ghost" size="icon" className="tool"
            onClick={() => {
              const next = document.documentElement.classList.toggle('dark');
              try { localStorage.setItem('publikit:theme', next ? 'dark' : 'light'); } catch { /* Storage is optional. */ }
            }}>
            <span className="sr-only dark:hidden">{t.dark}</span>
            <span className="sr-only hidden dark:block">{t.light}</span>
            <Sun aria-hidden className="dark:hidden" /><Moon aria-hidden className="hidden dark:block" />
          </Button>
        </div>
      </div>
    </header>
    {sidebar && <aside id="desktop-side" className="site-side" hidden={collapsed}>
      <Sidebar {...sidebar} />
    </aside>}
    <Drawer side="start" modal open={menu} onOpenChange={setMenu}>
      <DrawerContent initialFocus="content" finalFocus={() => mobileNav.current}
        closeButtonLabel={t.close} className="site-drawer" contentClassName="overflow-hidden">
        <DrawerTitle className="drawer-heading">{t.menu}</DrawerTitle>
        <nav id="mobile-navigation" aria-label={t.menu}>{links}</nav>
        {sidebar ? <Sidebar {...sidebar} onNavigate={() => setMenu(false)} /> :
          <nav className="side-menu" aria-label={t.related}>
            <ScrollArea className="side-scroll" fade={false}>
              <div className="side-list">
                <Shortcuts {...{ lang, page, demo }} onNavigate={() => setMenu(false)} />
              </div>
            </ScrollArea>
          </nav>}
      </DrawerContent>
    </Drawer>
    <Dialog open={open} onOpenChange={(next) => next ? setOpen(true) : closeSearch()}>
      <DialogContent finalFocus={() => search.current} closeButtonLabel={t.close} className="search-box">
        <DialogTitle>{t.query}</DialogTitle>
        <Input autoFocus value={term} aria-label={t.query} placeholder={t.search + '…'}
          onChange={(event) => setTerm(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && results.length && !event.nativeEvent.isComposing) {
              closeSearch();
              location.href = results[0].url;
            }
          }} />
        <ScrollArea className="matches max-h-[52dvh]">
          {!results.length && <p role="status">{failed ? w.error : index ? t.empty : w.load}</p>}
          {results.map(({ name, url }) => <a href={url} key={url + name} onClick={closeSearch}>
            {name}<ArrowUpRight size={16} aria-hidden />
          </a>)}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  </>;
}
