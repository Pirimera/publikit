import { useState } from 'react';
import { Paintbrush } from 'lucide-react';
import { Button } from '@publikit/ui';
import {
  ColorPicker,
  ColorPickerContent,
  ColorPickerField,
  ColorPickerInputGroup,
  ColorPickerPopover,
  ColorPickerTrigger,
  type ColorFormat,
  type ColorPickerLabels,
  type ColorPresetGroup,
  type ContrastCategory,
  type ContrastLevel,
} from '@publikit/colorpicker';
import { defineDemo, usePreviewEnv, type LocaleCode } from '../../kit';

const BRAND_PRESETS: ColorPresetGroup[] = [
  { label: 'Brand', colors: ['#6d5ef8', '#22b8a7', '#f59e0b', '#ef4444', '#0ea5e9'] },
  { label: 'Neutrals', colors: ['#0f172a', '#334155', '#64748b', '#cbd5e1', '#f8fafc'] },
];

const FLAT_PRESETS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899'];

const COMPACT_SECTIONS = { harmony: false, tintsShades: false, dualPreview: false };

/** A few translated strings, to show that `labels` follows the toolbar locale. */
const LOCALIZED: Record<LocaleCode, Partial<ColorPickerLabels>> = {
  en: {},
  tr: { swatch: 'Renk seç', hex: 'Hex', presets: 'Hazır renkler', recent: 'Son kullanılanlar', favorites: 'Favoriler', contrast: 'Kontrast' },
  ar: { swatch: 'اختر لونًا', hex: 'Hex', presets: 'ألوان جاهزة', recent: 'الأخيرة', favorites: 'المفضلة', contrast: 'التباين' },
};

function Value({ children }: { children: string }) {
  return <code className="text-xs text-muted-foreground">{children}</code>;
}

function Compositions() {
  const { locale } = usePreviewEnv();
  const [field, setField] = useState('#6d5ef8');
  const [group, setGroup] = useState('#22b8a7cc');
  const [swatch, setSwatch] = useState('#f59e0b');
  return (
    <div className="grid max-w-2xl gap-6 sm:grid-cols-3">
      <div className="space-y-2">
        <p className="text-xs font-medium">Swatch + field</p>
        <ColorPicker value={field} onChange={setField} labels={LOCALIZED[locale]} className="flex items-center gap-2">
          <ColorPickerPopover>
            <ColorPickerTrigger />
            <ColorPickerContent />
          </ColorPickerPopover>
          <ColorPickerField />
        </ColorPicker>
        <Value>{field}</Value>
      </div>
      <div className="space-y-2">
        <p className="text-xs font-medium">Input group</p>
        <ColorPicker value={group} onChange={setGroup} labels={LOCALIZED[locale]} className="flex">
          <ColorPickerInputGroup>
            <ColorPickerPopover>
              <ColorPickerTrigger size="sm" />
              <ColorPickerContent />
            </ColorPickerPopover>
            <ColorPickerField appearance="bare" />
          </ColorPickerInputGroup>
        </ColorPicker>
        <Value>{group}</Value>
      </div>
      <div className="space-y-2">
        <p className="text-xs font-medium">Swatch only</p>
        <div className="flex items-center gap-4">
          <ColorPicker value={swatch} onChange={setSwatch} labels={LOCALIZED[locale]}>
            <ColorPickerPopover>
              <ColorPickerTrigger />
              <ColorPickerContent />
            </ColorPickerPopover>
          </ColorPicker>
          <ColorPicker value={swatch} onChange={setSwatch} labels={LOCALIZED[locale]}>
            <ColorPickerPopover>
              <ColorPickerTrigger size="sm" />
              <ColorPickerContent />
            </ColorPickerPopover>
          </ColorPicker>
        </div>
        <Value>{swatch}</Value>
      </div>
    </div>
  );
}

function Placement() {
  const [color, setColor] = useState('#6d5ef8');
  const sides = ['bottom', 'top', 'left', 'right'] as const;
  return (
    <div className="flex flex-wrap items-center justify-center gap-8 py-10">
      {sides.map((side) => (
        <div key={side} className="flex flex-col items-center gap-2">
          <ColorPicker value={color} onChange={setColor} alpha={false}>
            <ColorPickerPopover>
              <ColorPickerTrigger />
              <ColorPickerContent side={side} align="center" sections={COMPACT_SECTIONS} />
            </ColorPickerPopover>
          </ColorPicker>
          <span className="text-xs text-muted-foreground">side=&quot;{side}&quot;</span>
        </div>
      ))}
    </div>
  );
}

function InlinePanel() {
  const { locale } = usePreviewEnv();
  const [color, setColor] = useState('#6d5ef8');
  const [recent, setRecent] = useState<string[]>(['#0ea5e9', '#ef4444']);
  return (
    <div className="flex flex-wrap items-start gap-4">
      <ColorPicker
        value={color}
        onChange={setColor}
        recentColors={recent}
        onRecentColorsChange={setRecent}
        labels={LOCALIZED[locale]}
        aria-label="Accent color"
      >
        <ColorPickerContent presets={FLAT_PRESETS} contrastAgainst="#ffffff" />
      </ColorPicker>
      <Value>{color}</Value>
    </div>
  );
}

function OpenPanel() {
  const { locale } = usePreviewEnv();
  const [color, setColor] = useState('#6d5ef8');
  const [open, setOpen] = useState(true);
  const [favorites, setFavorites] = useState<string[]>(['#22B8A7', '#F59E0B']);
  const [recent, setRecent] = useState<string[]>(['#0ea5e9', '#ef4444', '#334155']);
  return (
    <div className="p-4">
      <ColorPicker
        value={color}
        onChange={setColor}
        favoriteColors={favorites}
        onFavoriteColorsChange={setFavorites}
        recentColors={recent}
        onRecentColorsChange={setRecent}
        labels={LOCALIZED[locale]}
        className="flex max-w-xs items-center gap-2"
      >
        <ColorPickerPopover open={open} onOpenChange={setOpen}>
          <ColorPickerTrigger />
          <ColorPickerContent contrastAgainst="#ffffff" presets={BRAND_PRESETS} />
        </ColorPickerPopover>
        <ColorPickerField />
      </ColorPicker>
    </div>
  );
}

function Formats() {
  const [color, setColor] = useState('rgb(34 184 167 / 0.8)');
  const [format, setFormat] = useState<ColorFormat>('rgb');
  const [opaque, setOpaque] = useState('#ef4444');
  return (
    <div className="grid max-w-2xl gap-6 sm:grid-cols-2">
      <div className="space-y-2">
        <p className="text-xs font-medium">Fields shown as: {format}</p>
        <ColorPicker value={color} onChange={setColor} format={format} onFormatChange={setFormat}>
          <ColorPickerContent sections={COMPACT_SECTIONS} />
        </ColorPicker>
        <Value>{color}</Value>
      </div>
      <div className="space-y-2">
        <p className="text-xs font-medium">Without alpha</p>
        <ColorPicker value={opaque} onChange={setOpaque} alpha={false}>
          <ColorPickerContent sections={COMPACT_SECTIONS} />
        </ColorPicker>
        <Value>{opaque}</Value>
      </div>
    </div>
  );
}

function LabelledField() {
  const [color, setColor] = useState('#1b4d3e');
  return (
    <div className="max-w-xs space-y-2">
      <label id="demo-brand-color-label" htmlFor="demo-brand-color" className="text-xs font-medium">
        Brand color
      </label>
      <ColorPicker value={color} onChange={setColor} alpha={false} className="flex items-center gap-2">
        <ColorPickerPopover>
          <ColorPickerTrigger aria-labelledby="demo-brand-color-label" />
          <ColorPickerContent />
        </ColorPickerPopover>
        <ColorPickerField id="demo-brand-color" />
      </ColorPicker>
      <Value>{color}</Value>
    </div>
  );
}

function Contrast() {
  const [onLight, setOnLight] = useState('#8a82f0');
  const [onDark, setOnDark] = useState('#4b4f58');
  const [category, setCategory] = useState<ContrastCategory>('auto');
  const [level, setLevel] = useState<ContrastLevel>('AA');
  return (
    <div className="grid max-w-2xl gap-6 sm:grid-cols-2">
      <div className="space-y-2">
        <p className="text-xs font-medium">Text on white</p>
        <ColorPicker value={onLight} onChange={setOnLight} alpha={false}>
          <ColorPickerPopover>
            <ColorPickerTrigger />
            <ColorPickerContent contrastAgainst="#ffffff" />
          </ColorPickerPopover>
        </ColorPicker>
      </div>
      <div className="space-y-2">
        <p className="text-xs font-medium">
          Large heading on dark, controlled: {category}, {level}
        </p>
        <ColorPicker value={onDark} onChange={setOnDark} alpha={false}>
          <ColorPickerPopover>
            <ColorPickerTrigger />
            <ColorPickerContent
              contrastAgainst="#111827"
              contrastCategory={category}
              onContrastCategoryChange={setCategory}
              contrastContent={{ type: 'text', fontSizePx: 28, fontWeight: 700 }}
              contrastLevel={level}
              onContrastLevelChange={setLevel}
            />
          </ColorPickerPopover>
        </ColorPicker>
      </div>
    </div>
  );
}

function Palettes() {
  const [grouped, setGrouped] = useState('#6d5ef8');
  const [flat, setFlat] = useState('#22c55e');
  const [favorites, setFavorites] = useState<string[]>(['#22B8A7']);
  const [recent, setRecent] = useState<string[]>([]);
  return (
    <div className="grid max-w-2xl gap-6 sm:grid-cols-2">
      <div className="space-y-2">
        <p className="text-xs font-medium">Preset groups, favorites and recents</p>
        <ColorPicker
          value={grouped}
          onChange={setGrouped}
          favoriteColors={favorites}
          onFavoriteColorsChange={setFavorites}
          maxFavorites={6}
          recentColors={recent}
          onRecentColorsChange={setRecent}
          maxRecent={5}
        >
          <ColorPickerPopover>
            <ColorPickerTrigger />
            <ColorPickerContent presets={BRAND_PRESETS} />
          </ColorPickerPopover>
        </ColorPicker>
        <p className="text-xs text-muted-foreground">
          Favorites: {favorites.join(', ') || 'none'} · Recent: {recent.join(', ') || 'none (added when the panel closes)'}
        </p>
      </div>
      <div className="space-y-2">
        <p className="text-xs font-medium">Flat presets only</p>
        <ColorPicker value={flat} onChange={setFlat}>
          <ColorPickerPopover>
            <ColorPickerTrigger />
            <ColorPickerContent presets={FLAT_PRESETS} sections={COMPACT_SECTIONS} />
          </ColorPickerPopover>
        </ColorPicker>
      </div>
    </div>
  );
}

function Minimal() {
  const [color, setColor] = useState('#0ea5e9');
  return (
    <ColorPicker value={color} onChange={setColor} alpha={false}>
      <ColorPickerPopover>
        <ColorPickerTrigger />
        <ColorPickerContent
          sections={{
            fields: false,
            preview: false,
            dualPreview: false,
            eyedropper: false,
            random: false,
            copy: false,
            harmony: false,
            tintsShades: false,
          }}
        />
      </ColorPickerPopover>
    </ColorPicker>
  );
}

function Disabled() {
  return (
    <div className="grid max-w-2xl gap-6 sm:grid-cols-2">
      <ColorPicker value="#6d5ef8" onChange={() => undefined} disabled className="flex items-center gap-2">
        <ColorPickerPopover>
          <ColorPickerTrigger />
          <ColorPickerContent />
        </ColorPickerPopover>
        <ColorPickerField />
      </ColorPicker>
      <ColorPicker value="#22b8a7" onChange={() => undefined} disabled className="flex">
        <ColorPickerInputGroup>
          <ColorPickerPopover>
            <ColorPickerTrigger size="sm" />
            <ColorPickerContent />
          </ColorPickerPopover>
          <ColorPickerField appearance="bare" />
        </ColorPickerInputGroup>
      </ColorPicker>
    </div>
  );
}

function CustomTrigger() {
  const [color, setColor] = useState('#fde047');
  return (
    <div className="flex items-center gap-3">
      <ColorPicker value={color} onChange={setColor}>
        <ColorPickerPopover>
          <ColorPickerTrigger
            render={
              <Button variant="outline" size="sm">
                <Paintbrush />
                Highlight
              </Button>
            }
          />
          <ColorPickerContent
            header={<p className="text-xs font-medium">Highlight colour</p>}
            footer={
              <Button size="sm" variant="outline" className="w-full" onClick={() => setColor('#fde047')}>
                Reset to default
              </Button>
            }
          />
        </ColorPickerPopover>
      </ColorPicker>
      <span aria-hidden className="h-5 w-10 rounded-sm border" style={{ backgroundColor: color }} />
      <Value>{color}</Value>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/colorpicker',
  title: 'Color Picker',
  description:
    'A solid colour picker built from parts: a root that holds the colour, a popover with its trigger and panel, and a colour field. The panel has the saturation / brightness area, hue and alpha sliders, value fields, palettes and optional WCAG contrast guidance.',
  covers: [
    'ColorPicker',
    'ColorPickerPopover',
    'ColorPickerTrigger',
    'ColorPickerContent',
    'ColorPickerField',
    'ColorPickerInputGroup',
  ],
  stories: [
    {
      name: 'Compositions',
      description: 'Swatch and field side by side, a field-like input group, or a swatch alone.',
      render: Compositions,
    },
    {
      name: 'Placement',
      description:
        '`ColorPickerContent` takes `side`, `align`, offsets and `anchor`. It flips when the side has no room and is never taller than the room it opened into; the body scrolls.',
      render: Placement,
    },
    {
      name: 'Panel in the page',
      description: '`ColorPickerContent` without a popover sits in the page. A colour joins the recents when focus leaves the picker.',
      render: InlinePanel,
    },
    {
      name: 'Open panel',
      description: 'Controlled `open`, with every section on: contrast against white, preset groups, favorites and recents.',
      onDemand: true,
      render: OpenPanel,
    },
    {
      name: 'Formats and alpha',
      description:
        '`value` takes any CSS color; `onChange` always emits hex (`#rrggbb`, or `#rrggbbaa` below full opacity). `format` only picks the fields.',
      render: Formats,
    },
    {
      name: 'Labelled field',
      description: 'Each part takes `id`, `aria-label` or `aria-labelledby`, so one `<label>` names both the swatch and the field.',
      render: LabelledField,
    },
    {
      name: 'Contrast guidance',
      description: '`contrastAgainst` takes an opaque surface. Dots show colors that fail the current target at the selected opacity.',
      render: Contrast,
    },
    { name: 'Palettes', render: Palettes },
    { name: 'Minimal sections', description: 'Area and hue only.', render: Minimal },
    { name: 'Disabled', render: Disabled },
    {
      name: 'Custom trigger, header and footer',
      description: '`ColorPickerTrigger render` replaces the swatch; `header` and `footer` stay put while the panel scrolls.',
      render: CustomTrigger,
    },
  ],
});
