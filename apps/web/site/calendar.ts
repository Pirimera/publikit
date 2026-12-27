import type { CalendarProps, CalendarValue } from '@publikit/ui';
import { useSyncExternalStore } from 'react';
import { modeFrom, type Mode, type Language } from './routes';
import type { Copy } from './content/en';

export interface Selection {
  mode: Mode;
  month: string;
  dates: string[];
}

export function initial(mode: Mode = 'range'): Selection {
  const days = { single: ['16'], multiple: ['09', '16', '23'], range: ['14', '18'] };
  return { mode, month: '2026-09', dates: days[mode].map((d) => '2026-09-' + d) };
}

const monthPattern = /^[1-9]\d{3}-(0[1-9]|1[0-2])$/;
function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !monthPattern.test(value.slice(0, 7))) return false;
  const date = new Date(value + 'T00:00Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function parseSelection(search: string): Selection | null {
  const params = new URLSearchParams(search);
  const mode = modeFrom(search);
  if (!mode || (params.has('component') && params.get('component') !== 'calendar')) return null;
  const start = initial(mode);
  const month = params.get('month') ?? start.month;
  const value = params.get('dates');
  const dates = value === null ? start.dates : value === '' ? [] : value.split(',');
  if (!monthPattern.test(month) || (mode === 'single' && dates.length > 1)
      || (mode === 'range' && dates.length > 2)
      || dates.some((date) => !validDate(date)) || (mode === 'multiple' && new Set(dates).size !== dates.length)
      || (mode === 'range' && dates.length === 2 && dates[0] > dates[1])) return null;
  return { mode, month, dates };
}

export function query({ mode, month, dates }: Selection) {
  return '?' + new URLSearchParams({ example: mode, month, dates: dates.join(',') });
}

function listen(notify: () => void) {
  window.addEventListener('popstate', notify);
  window.addEventListener('publikit-selection', notify);
  return () => {
    window.removeEventListener('popstate', notify);
    window.removeEventListener('publikit-selection', notify);
  };
}

export function useQuery() {
  return useSyncExternalStore(listen, () => window.location.search, () => '');
}

export function changeSelection(next: Selection, push = false) {
  setQuery(query(next), push, '');
}

export function setQuery(search: string, push = true, hash = location.hash) {
  const url = location.pathname + search + hash;
  if (push) history.pushState(null, '', url);
  else history.replaceState(history.state, '', url);
  window.dispatchEvent(new Event('publikit-selection'));
}

export function selected({ mode, dates }: Selection): CalendarValue {
  return mode === 'single' ? (dates[0] ?? null) : dates;
}

export function weekInMonth({ dates, month }: Selection) {
  const day = new Date(month + '-01T00:00Z').getUTCDay();
  const first = 1 + (7 - day) % 7;
  const iso = (n: number) => month + '-' + String(n).padStart(2, '0');
  const start = dates[0] === iso(first + 7) ? first + 14 : first + 7;
  return [iso(start), iso(start + 6)];
}

export const fields = [
  ['mode', '"single" | "multiple" | "range"'], ['value', 'CalendarValue'],
  ['defaultValue', 'CalendarValue'], ['onValueChange', '(value, details) => void'],
  ['defaultMonth', 'string'], ['locale', 'string'], ['weekStartsOn', 'number'],
] as const satisfies ReadonlyArray<[keyof CalendarProps, string]>;

export function snippet(state: Selection, lang: Language, text: Copy, dir: 'ltr' | 'rtl') {
  return [
    "import { Calendar, UiLabelsProvider } from '@publikit/ui';",
    '',
    'export default function Example() {',
    '  return (',
    '    <UiLabelsProvider labels={{',
    '      previousMonth: ' + JSON.stringify(text.previousMonth) + ',',
    '      nextMonth: ' + JSON.stringify(text.nextMonth) + ',',
    '    }}>',
    '      <Calendar',
    '        aria-label=' + JSON.stringify(text.calendarTitle),
    '        mode="' + state.mode + '"',
    '        locale="' + lang + '"',
    '        dir="' + dir + '"',
    '        weekStartsOn={0}',
    '        weekdayFormat="short"',
    '        defaultMonth="' + state.month + '"',
    '        defaultValue={' + JSON.stringify(selected(state)) + '}',
    '      />',
    '    </UiLabelsProvider>',
    '  );',
    '}',
  ].join('\n');
}
