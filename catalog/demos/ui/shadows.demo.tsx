import { defineDemo } from '../../kit';

const SHADOWS = [
  ['shadow-xs', 'The MultiSelect trigger'],
  ['shadow-sm', 'Cards, tabs, toolbars, action chips'],
  ['shadow-md', 'Popovers, menus, selects, tooltips, hover cards'],
  ['shadow-lg', 'Dialogs, toasts, the floating action button, glow buttons'],
  ['shadow-xl', 'Catalog cards on hover, chart tooltips, the tray bar'],
] as const;

function Elevation() {
  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {SHADOWS.map(([utility, use]) => (
        <li key={utility} className={`${utility} space-y-1 rounded-lg border bg-card p-5 text-card-foreground`}>
          <p dir="ltr" className="text-start font-mono text-sm font-medium">
            {utility}
          </p>
          <p className="text-sm text-muted-foreground">{use}</p>
        </li>
      ))}
    </ul>
  );
}

export default defineDemo({
  kind: 'foundation',
  entry: '@publikit/ui',
  title: 'Shadows',
  description:
    'Tailwind’s shadows, by layer. A dark surface shows them less, so overlays also carry a border; elevation never depends on the shadow alone.',
  covers: [],
  stories: [{ name: 'Elevation', render: Elevation }],
});
