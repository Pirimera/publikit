import { useEffect, useRef, useState } from 'react';
import { ChevronDown, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { Button } from '@publikit/ui';
import { COMPARE_MODES } from '../src/app/compare';
import { VIEWPORTS } from '../src/app/viewports';
import { languages, type Language } from './routes';
import { labels } from './content/website';
import { defaults, updatePreview, usePreview } from './preview';

export default function PreviewControls({ lang }: { lang: Language }) {
  const { settings, env, screen, available } = usePreview(lang);
  const w = labels(lang);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const custom = settings.locale !== 'auto' || settings.dir !== 'auto' || settings.viewport !== 'full' || settings.compare !== 'off';
  useEffect(() => {
    if (!open) return;
    function outside(event: Event) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setOpen(false);
      trigger.current?.focus();
    }
    document.addEventListener('keydown', escape);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('keydown', escape);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [open]);

  return <div className="preview-controls" ref={root}>
    <Button ref={trigger} disabled={!available} className="preview-trigger" size="icon" variant="ghost" title={w.viewOptions}
      aria-label={w.viewOptions} aria-expanded={open} aria-controls="preview-options" data-custom={custom}
      onClick={() => setOpen(!open)}><SlidersHorizontal /></Button>
    <div id="preview-options" role="group" aria-label={w.viewOptions}>
      <label>{w.previewLanguage}
        <span><bdi>{env.locale.toUpperCase()}</bdi><ChevronDown size={13} /></span>
        <select disabled={!available} aria-label={w.previewLanguage} value={settings.locale}
          onChange={e => updatePreview({ locale: e.target.value as typeof settings.locale, dir: 'auto' })}>
          <option value="auto">{w.followSite}</option>
          {languages.map(key => <option key={key} value={key} lang={key}>
            {{ en: 'English', tr: 'Türkçe', ar: 'العربية' }[key]}
          </option>)}
        </select>
      </label>
      <label>{w.direction}
        <span><bdi>{env.dir.toUpperCase()}</bdi><ChevronDown size={13} /></span>
        <select disabled={!available} aria-label={w.direction} value={settings.dir}
          onChange={e => updatePreview({ dir: e.target.value as typeof settings.dir })}>
          <option value="auto">{w.auto}</option><option value="ltr">LTR</option><option value="rtl">RTL</option>
        </select>
      </label>
      <label>{w.viewport}
        <span>{screen.width ? screen.width + ' px' : w.full}<ChevronDown size={13} /></span>
        <select disabled={!available} aria-label={w.viewport} value={settings.viewport}
          onChange={e => updatePreview({ viewport: e.target.value as typeof settings.viewport })}>
          {VIEWPORTS.map(item => <option key={item.id} value={item.id}>{item.width ? item.width + ' px' : w.full}</option>)}
        </select>
      </label>
      <label>{w.compare}
        <span>{w[settings.compare]}<ChevronDown size={13} /></span>
        <select disabled={!available} aria-label={w.compare} value={settings.compare}
          onChange={e => updatePreview({ compare: e.target.value as typeof settings.compare })}>
          {COMPARE_MODES.map(key => <option key={key} value={key}>{w[key]}</option>)}
        </select>
      </label>
      <Button variant="ghost" size="icon-sm" title={w.resetPreview} aria-label={w.resetPreview}
        className="preview-reset" disabled={!custom} onClick={() => updatePreview(defaults)}><RotateCcw /><span>{w.resetPreview}</span></Button>
    </div>
  </div>;
}
