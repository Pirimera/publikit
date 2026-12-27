export const languages = ['en', 'tr', 'ar'] as const;
export type Language = (typeof languages)[number];
export const modes = ['single', 'multiple', 'range'] as const;
export type Mode = (typeof modes)[number];
export const routes = {
  home: '', docs: 'docs/', agents: 'docs/agents/',
  generative: 'docs/generative-ui/', agent: 'examples/agent/', generate: 'examples/generate/',
  journal: 'examples/field-journal/',
} as const;
export type Page = keyof typeof routes;
export const calendarId = 'ui/calendar';

export function route(lang: Language, page: Page, demo = '') {
  return (lang === 'en' ? '/' : '/' + lang + '/') + routes[page] + (demo ? demo + '/' : '');
}

export function sitePaths(ids: string[]) {
  const pages = (Object.keys(routes) as Page[]).map(page => ({ page, demo: '' }));
  for (const demo of ids) pages.push({ page: 'docs', demo });
  return languages.flatMap(lang => pages.map(({ page, demo }) => ({
    params: { path: route(lang, page, demo).slice(1, -1) || undefined },
    props: { lang, page, demo },
  })));
}

export function modeFrom(search: string): Mode | null {
  const value = new URLSearchParams(search).get('example');
  return value === null ? 'range' : modes.find((m) => m === value) ?? null;
}
