import { useSyncExternalStore } from 'react';
import type { Direction, PreviewEnv } from 'publikit-catalog/env';
import { COMPARE_MODES, comparePanes, type CompareMode } from '../src/app/compare';
import { VIEWPORTS, type ViewportId } from '../src/app/viewports';
import { languages, type Language } from './routes';

interface Settings {
  locale: Language | 'auto';
  dir: Direction | 'auto';
  viewport: ViewportId;
  compare: CompareMode;
}

const key = 'publikit:preview';
export const defaults: Settings = { locale: 'auto', dir: 'auto', viewport: 'full', compare: 'off' };

function read(): Settings {
  try {
    const stored = localStorage.getItem(key);
    if (!stored) return defaults;
    const data = JSON.parse(stored);
    return {
      locale: languages.find(value => value === data.locale) ?? 'auto',
      dir: data.dir === 'ltr' || data.dir === 'rtl' ? data.dir : 'auto',
      viewport: VIEWPORTS.find(item => item.id === data.viewport)?.id ?? 'full',
      compare: COMPARE_MODES.find(value => value === data.compare) ?? 'off',
    };
  } catch { return defaults; }
}

// Header, examples and special tools are separate Astro islands on one document.
const listeners = new Set<() => void>();
const server = { settings: defaults, dark: false };
let state = typeof document === 'undefined' ? server : { settings: read(), dark: document.documentElement.classList.contains('dark') };
let observer: MutationObserver | undefined;
function publish(settings: Settings) {
  state = { settings, dark: document.documentElement.classList.contains('dark') };
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!observer) {
    observer = new MutationObserver(() => publish(state.settings));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      observer?.disconnect();
      observer = undefined;
    }
  };
}

export function updatePreview(patch: Partial<Settings>) {
  const settings = { ...state.settings, ...patch };
  try { localStorage.setItem(key, JSON.stringify(settings)); } catch { /* Session-only changes. */ }
  publish(settings);
}

export function usePreview(lang: Language) {
  const snapshot = useSyncExternalStore(subscribe, () => state, () => server);
  const { settings, dark } = snapshot;
  const locale = settings.locale === 'auto' ? lang : settings.locale;
  const env: PreviewEnv = {
    locale, theme: dark ? 'dark' : 'light',
    dir: settings.dir === 'auto' ? (locale === 'ar' ? 'rtl' : 'ltr') : settings.dir,
  };
  const screen = VIEWPORTS.find(item => item.id === settings.viewport) ?? VIEWPORTS[0];
  return { settings, env, screen, available: snapshot !== server, panes: comparePanes(env, settings.compare) };
}
