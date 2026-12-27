import { useSyncExternalStore } from 'react';
import { Badge } from '@publikit/ui';
import { defineDemo } from '../../kit';

/** A surface token and, when it has one, the token for text on it. */
type Pair = readonly [surface: string, text?: string];

/** Re-renders when the theme class changes on <html>. */
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  return () => observer.disconnect();
}

function useDocumentVersion(): string {
  return useSyncExternalStore(subscribe, () => document.documentElement.className);
}

function readToken(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
}

/** `243 75% 59%` → relative luminance (WCAG 2). */
function luminance(hsl: string): number | undefined {
  const match = /^(-?[\d.]+)\s+([\d.]+)%\s+([\d.]+)%$/.exec(hsl);
  if (!match) {
    return undefined;
  }
  const [h, s, l] = [Number(match[1]), Number(match[2]) / 100, Number(match[3]) / 100];
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const channel = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear(channel(0)) + 0.7152 * linear(channel(8)) + 0.0722 * linear(channel(4));
}

function contrast(a: string, b: string): number | undefined {
  const [la, lb] = [luminance(a), luminance(b)];
  if (la === undefined || lb === undefined) {
    return undefined;
  }
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function ContrastBadge({ ratio: exact }: { ratio: number }) {
  // Rounded down: 4.48 must not read as a passing 4.5.
  const ratio = Math.floor(exact * 10) / 10;
  const level = ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : ratio >= 3 ? 'AA large' : 'Fails';
  return (
    <Badge variant={ratio >= 4.5 ? 'outline' : 'destructive'} className="bg-background font-mono tabular-nums text-foreground">
      {ratio.toFixed(1)}:1 {level}
    </Badge>
  );
}

function Swatch({ pair }: { pair: Pair }) {
  useDocumentVersion();
  const [surface, text] = pair;
  const surfaceValue = readToken(surface);
  const textValue = text ? readToken(text) : undefined;
  const ratio = textValue ? contrast(surfaceValue, textValue) : undefined;
  // The sidebar background token is exposed to Tailwind as `sidebar`.
  const utility = surface === 'sidebar-background' ? 'sidebar' : surface;

  return (
    <li className="overflow-hidden rounded-lg border">
      <div
        className="flex h-20 items-end justify-between p-3"
        style={{ background: `hsl(var(--${surface}))`, color: text ? `hsl(var(--${text}))` : undefined }}
      >
        {text ? <span className="text-2xl font-semibold">Aa</span> : <span />}
        {ratio !== undefined && <ContrastBadge ratio={ratio} />}
      </div>
      <dl dir="ltr" className="space-y-1 p-3 text-start text-xs">
        <div className="flex justify-between gap-2">
          <dt className="font-mono font-medium text-foreground">--{surface}</dt>
          <dd className="font-mono text-muted-foreground">{surfaceValue}</dd>
        </div>
        {text && (
          <div className="flex justify-between gap-2">
            <dt className="font-mono text-foreground">--{text}</dt>
            <dd className="font-mono text-muted-foreground">{textValue}</dd>
          </div>
        )}
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">Tailwind</dt>
          <dd className="font-mono text-muted-foreground">bg-{utility}</dd>
        </div>
      </dl>
    </li>
  );
}

function SwatchGrid({ pairs }: { pairs: readonly Pair[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {pairs.map((pair) => (
        <Swatch key={pair[0]} pair={pair} />
      ))}
    </ul>
  );
}

const SURFACES: readonly Pair[] = [
  ['background', 'foreground'],
  ['card', 'card-foreground'],
  ['popover', 'popover-foreground'],
  ['muted', 'muted-foreground'],
  ['surface-1'],
  ['surface-2'],
  ['surface-3'],
  ['surface-hover'],
];

const ACTIONS: readonly Pair[] = [
  ['primary', 'primary-foreground'],
  ['secondary', 'secondary-foreground'],
  ['accent', 'accent-foreground'],
  ['destructive', 'destructive-foreground'],
];

const STATUS: readonly Pair[] = [
  ['success', 'success-foreground'],
  ['warning', 'warning-foreground'],
  ['badge', 'badge-foreground'],
];

const LINES: readonly Pair[] = [['border'], ['input'], ['ring']];

const SIDEBAR: readonly Pair[] = [
  ['sidebar-background', 'sidebar-foreground'],
  ['sidebar-primary', 'sidebar-primary-foreground'],
  ['sidebar-accent', 'sidebar-accent-foreground'],
  ['sidebar-border'],
  ['sidebar-ring'],
];

function Surfaces() {
  return <SwatchGrid pairs={SURFACES} />;
}

function Actions() {
  return <SwatchGrid pairs={ACTIONS} />;
}

function Status() {
  return <SwatchGrid pairs={STATUS} />;
}

function Lines() {
  return <SwatchGrid pairs={LINES} />;
}

function Sidebar() {
  return <SwatchGrid pairs={SIDEBAR} />;
}

export default defineDemo({
  kind: 'foundation',
  entry: '@publikit/ui',
  title: 'Colors',
  description:
    'Every colour token the packages read, with its value in the current theme. A pair shows its WCAG contrast. Define them on `:root` and `.dark` as HSL components, or import `@publikit/ui/palette.css` for the publikit brand.',
  covers: [],
  stories: [
    { name: 'Surfaces', description: 'Page, card, popover and muted areas, with the text that sits on them.', render: Surfaces },
    { name: 'Actions', description: 'Buttons and selected states.', render: Actions },
    { name: 'Status', description: 'Success, warning and count badges.', render: Status },
    { name: 'Lines', description: 'Borders, field outlines and the focus ring.', render: Lines },
    { name: 'Sidebar', description: 'Sidebar tokens have their own set, so a rail or side panel can differ from the page.', render: Sidebar },
  ],
});
