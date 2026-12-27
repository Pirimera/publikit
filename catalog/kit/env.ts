import { createContext, useContext } from 'react';
import type { Locale } from 'date-fns';
import { ar, enUS, tr } from 'date-fns/locale';

export const THEMES = ['light', 'dark'] as const;
export const DIRECTIONS = ['ltr', 'rtl'] as const;
export const LOCALES = ['en', 'tr', 'ar'] as const;

export type Theme = (typeof THEMES)[number];
export type Direction = (typeof DIRECTIONS)[number];
export type LocaleCode = (typeof LOCALES)[number];

/** What the toolbar controls. Carried to the frame in its URL hash. */
export interface PreviewEnv {
  theme: Theme;
  dir: Direction;
  locale: LocaleCode;
}

export const DEFAULT_ENV: PreviewEnv = { theme: 'light', dir: 'ltr', locale: 'en' };

/** The theme the system asks for: the default until the reader picks one. */
export function systemTheme(): Theme {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

const DATE_LOCALES: Record<LocaleCode, Locale> = { en: enUS, tr, ar };

function pick<T extends string>(allowed: readonly T[], value: string | null, fallback: T): T {
  return allowed.find((item) => item === value) ?? fallback;
}

/** `theme=dark&dir=rtl&locale=ar`; unknown or missing values fall back to the defaults. */
export function parseEnv(source: string): PreviewEnv {
  const params = new URLSearchParams(source.replace(/^#/, ''));
  return {
    theme: pick(THEMES, params.get('theme'), DEFAULT_ENV.theme),
    dir: pick(DIRECTIONS, params.get('dir'), DEFAULT_ENV.dir),
    locale: pick(LOCALES, params.get('locale'), DEFAULT_ENV.locale),
  };
}

export function serializeEnv(env: PreviewEnv): string {
  return new URLSearchParams({ theme: env.theme, dir: env.dir, locale: env.locale }).toString();
}

/** Theme class, direction and language on the document: popups portal to `body`, so they must be set here. */
export function applyEnvToDocument(env: PreviewEnv, target: Document = document): void {
  const root = target.documentElement;
  const dark = env.theme === 'dark';
  root.classList.toggle('dark', dark);
  root.style.colorScheme = dark ? 'dark' : 'light';
  root.dir = env.dir;
  root.lang = env.locale;
  // The browser chrome around the page (mobile address bar, installed app title bar) takes the page background.
  const background = target.defaultView?.getComputedStyle(root).getPropertyValue('--background').trim();
  if (background) {
    target.querySelector('meta[name="theme-color"]')?.setAttribute('content', `hsl(${background})`);
  }
}

export const PreviewEnvContext = createContext<PreviewEnv>(DEFAULT_ENV);

/**
 * The toolbar state, for stories whose component takes a locale or direction
 * as a prop. `dateLocale` is the date-fns locale for the chosen language.
 */
export function usePreviewEnv(): PreviewEnv & { dateLocale: Locale } {
  const env = useContext(PreviewEnvContext);
  return { ...env, dateLocale: DATE_LOCALES[env.locale] };
}

/**
 * Home-indicator inset the frame should pretend, in pixels. `0` leaves the
 * document on `env(safe-area-inset-bottom)`. Capped so a crafted query cannot
 * push chrome off the page.
 */
const MAX_SAFE_AREA = 80;

/** Address of the frame document for a demo, or for one of its stories alone. */
export function frameUrl(demoId: string, env: PreviewEnv, story?: string, safeAreaBottom = 0): string {
  const query = new URLSearchParams({ demo: demoId });
  if (story) {
    query.set('story', story);
  }
  if (safeAreaBottom > 0) {
    query.set('inset', String(Math.min(safeAreaBottom, MAX_SAFE_AREA)));
  }
  return `/frame/?${query.toString()}#${serializeEnv(env)}`;
}

/** The `inset` query of a frame address, or `0` when it is absent or not a size we set. */
export function readSafeArea(search: string): number {
  const value = Number(new URLSearchParams(search).get('inset'));
  return Number.isInteger(value) && value > 0 && value <= MAX_SAFE_AREA ? value : 0;
}

/**
 * Sets `--safe-area-bottom` on the document. Bottom navigation reads it and
 * falls back to `env(safe-area-inset-bottom)` when it is absent.
 */
export function applySafeArea(px: number, target: Document = document): void {
  const root = target.documentElement;
  if (px > 0) {
    root.style.setProperty('--safe-area-bottom', `${px}px`);
  } else {
    root.style.removeProperty('--safe-area-bottom');
  }
}
