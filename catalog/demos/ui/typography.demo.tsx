import { defineDemo } from '../../kit';

const FAMILIES = [
  {
    utility: 'font-sans',
    role: 'Text. The only family the packages use.',
    sample: 'Budget vote delayed until spring',
  },
  {
    utility: 'font-display',
    role: 'Headings and the logo, set by the host. The publikit brand uses Space Grotesk.',
    sample: 'Budget vote delayed until spring',
  },
  {
    utility: 'font-mono',
    role: 'Code, ids and keyboard keys.',
    sample: "import { Button } from '@publikit/ui';",
  },
] as const;

const SCALE = [
  ['text-xs', '12px'],
  ['text-sm', '14px'],
  ['text-base', '16px'],
  ['text-lg', '18px'],
  ['text-xl', '20px'],
  ['text-2xl', '24px'],
  ['text-3xl', '30px'],
  ['text-4xl', '36px'],
] as const;

const WEIGHTS = [
  ['font-normal', '400'],
  ['font-medium', '500'],
  ['font-semibold', '600'],
  ['font-bold', '700'],
] as const;

function Families() {
  return (
    <ul className="space-y-6">
      {FAMILIES.map((family) => (
        <li key={family.utility} className="space-y-1">
          <p className={`${family.utility} text-2xl`}>{family.sample}</p>
          <p dir="ltr" className="text-start text-sm text-muted-foreground">
            <code className="font-mono text-foreground">{family.utility}</code> · {family.role}
          </p>
        </li>
      ))}
    </ul>
  );
}

function Scale() {
  return (
    <ul className="space-y-3">
      {SCALE.map(([utility, size]) => (
        <li key={utility} className="flex items-baseline gap-4">
          <span dir="ltr" className="w-28 shrink-0 font-mono text-xs text-muted-foreground">
            {utility} · {size}
          </span>
          <span className={`${utility} truncate`}>Harbour tunnel opens two years late</span>
        </li>
      ))}
    </ul>
  );
}

function Weights() {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {WEIGHTS.map(([utility, weight]) => (
        <li key={utility} className="space-y-1">
          <p className={`${utility} text-xl`}>Editor’s note</p>
          <p dir="ltr" className="text-start font-mono text-xs text-muted-foreground">
            {utility} · {weight}
          </p>
        </li>
      ))}
    </ul>
  );
}

function Scripts() {
  return (
    <ul className="space-y-4 text-lg">
      <li lang="en">The quick brown fox jumps over the lazy dog.</li>
      <li lang="tr">Pijamalı hasta yağız şoföre çabucak güvendi.</li>
      <li lang="ar" dir="rtl" className="text-start">
        نصٌّ حكيمٌ له سرٌّ قاطعٌ وذو شأنٍ عظيمٍ مكتوبٌ على ثوبٍ أخضرَ.
      </li>
    </ul>
  );
}

export default defineDemo({
  kind: 'foundation',
  entry: '@publikit/ui',
  title: 'Typography',
  description:
    'Tailwind’s type scale with the host’s families. Parts set size and weight; the family comes from `--font-sans`, so a host changes it in one place.',
  covers: [],
  stories: [
    { name: 'Families', render: Families },
    { name: 'Scale', description: 'The sizes the components use. Body text is `text-sm`.', render: Scale },
    { name: 'Weights', render: Weights },
    {
      name: 'Scripts',
      description: 'English, Turkish and Arabic text samples. Arabic falls back to the system font when the family has no Arabic glyphs.',
      render: Scripts,
    },
  ],
});
