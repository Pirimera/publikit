import type * as React from 'react';
import { Eye, MousePointerClick } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, Pie, PieChart, XAxis, YAxis } from 'recharts';
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartStyle,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@publikit/ui/chart';
import { defineDemo } from '../../kit';

const TRAFFIC = [
  { month: 'Jun', views: 18600, clicks: 8000 },
  { month: 'Jul', views: 30500, clicks: 12400 },
  { month: 'Aug', views: 23700, clicks: 9800 },
  { month: 'Sep', views: 27300, clicks: 15200 },
  { month: 'Oct', views: 20900, clicks: 11000 },
  { month: 'Nov', views: 31400, clicks: 14600 },
];

const trafficConfig = {
  views: { label: 'Page views', color: 'hsl(246 70% 62%)' },
  clicks: { label: 'Clicks', color: 'hsl(172 60% 42%)' },
} satisfies ChartConfig;

const compact = (value: number) => `${Math.round(value / 1000)}k`;

function BarStory() {
  return (
    <ChartContainer config={trafficConfig} className="max-h-72 w-full max-w-2xl">
      <BarChart accessibilityLayer data={TRAFFIC}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis tickLine={false} axisLine={false} tickFormatter={compact} width={36} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="views" fill="var(--color-views)" radius={4} />
        <Bar dataKey="clicks" fill="var(--color-clicks)" radius={4} />
      </BarChart>
    </ChartContainer>
  );
}

function LineStory() {
  return (
    <ChartContainer config={trafficConfig} className="max-h-72 w-full max-w-2xl">
      <LineChart accessibilityLayer data={TRAFFIC} margin={{ left: 12, right: 12 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
        <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="line" />} />
        <ChartLegend verticalAlign="top" content={<ChartLegendContent />} />
        <Line dataKey="views" type="monotone" stroke="var(--color-views)" strokeWidth={2} dot={false} />
        <Line dataKey="clicks" type="monotone" stroke="var(--color-clicks)" strokeWidth={2} dot={false} />
      </LineChart>
    </ChartContainer>
  );
}

function AreaStory() {
  return (
    <ChartContainer config={trafficConfig} className="max-h-72 w-full max-w-2xl">
      <AreaChart accessibilityLayer data={TRAFFIC} margin={{ left: 12, right: 12 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
        <ChartTooltip content={<ChartTooltipContent indicator="dashed" />} />
        <Area
          dataKey="clicks"
          type="natural"
          stackId="traffic"
          fill="var(--color-clicks)"
          fillOpacity={0.4}
          stroke="var(--color-clicks)"
        />
        <Area
          dataKey="views"
          type="natural"
          stackId="traffic"
          fill="var(--color-views)"
          fillOpacity={0.4}
          stroke="var(--color-views)"
        />
      </AreaChart>
    </ChartContainer>
  );
}

const SECTIONS = [
  { section: 'politics', stories: 275, fill: 'var(--color-politics)' },
  { section: 'economy', stories: 200, fill: 'var(--color-economy)' },
  { section: 'sports', stories: 187, fill: 'var(--color-sports)' },
  { section: 'culture', stories: 90, fill: 'var(--color-culture)' },
];

const sectionConfig = {
  stories: { label: 'Stories' },
  politics: { label: 'Politics', color: 'hsl(246 70% 62%)' },
  economy: { label: 'Economy', color: 'hsl(172 60% 42%)' },
  sports: { label: 'Sports', color: 'hsl(35 90% 55%)' },
  culture: { label: 'Culture', color: 'hsl(340 75% 58%)' },
} satisfies ChartConfig;

function PieStory() {
  return (
    <ChartContainer config={sectionConfig} className="aspect-square max-h-80 w-full max-w-sm">
      <PieChart accessibilityLayer>
        <ChartTooltip content={<ChartTooltipContent nameKey="section" hideLabel />} />
        <Pie data={SECTIONS} dataKey="stories" nameKey="section" innerRadius={60} strokeWidth={4} />
        <ChartLegend content={<ChartLegendContent nameKey="section" />} />
      </PieChart>
    </ChartContainer>
  );
}

const themedConfig = {
  views: {
    label: 'Page views',
    icon: Eye,
    theme: { light: 'hsl(246 75% 45%)', dark: 'hsl(246 90% 78%)' },
  },
  clicks: {
    label: 'Clicks',
    icon: MousePointerClick,
    theme: { light: 'hsl(20 85% 45%)', dark: 'hsl(35 95% 65%)' },
  },
} satisfies ChartConfig;

function ThemedColorsAndIcons() {
  return (
    <ChartContainer config={themedConfig} className="max-h-72 w-full max-w-2xl">
      <BarChart accessibilityLayer data={TRAFFIC}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="views" stackId="a" fill="var(--color-views)" radius={[0, 0, 4, 4]} />
        <Bar dataKey="clicks" stackId="a" fill="var(--color-clicks)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartContainer>
  );
}

const TOOLTIPS = [
  { label: 'indicator="dot" (default)', props: {} },
  { label: 'indicator="line"', props: { indicator: 'line' } },
  { label: 'indicator="dashed"', props: { indicator: 'dashed' } },
  { label: 'hideLabel', props: { hideLabel: true } },
  { label: 'hideIndicator', props: { hideIndicator: true } },
] as const;

function TooltipChart({ single, children }: { single?: boolean; children: React.ReactElement }) {
  return (
    <ChartContainer config={trafficConfig} className="aspect-auto h-44 w-64">
      <BarChart accessibilityLayer data={TRAFFIC}>
        <XAxis dataKey="month" tickLine={false} axisLine={false} />
        <ChartTooltip defaultIndex={1} content={children} />
        <Bar dataKey="views" fill="var(--color-views)" radius={2} />
        {single ? null : <Bar dataKey="clicks" fill="var(--color-clicks)" radius={2} />}
      </BarChart>
    </ChartContainer>
  );
}

function TooltipVariants() {
  return (
    <div className="flex flex-wrap items-start gap-6">
      {TOOLTIPS.map(({ label, props }) => (
        <figure key={label} className="space-y-2">
          <TooltipChart>
            <ChartTooltipContent {...props} />
          </TooltipChart>
          <figcaption className="text-xs text-muted-foreground">{label}</figcaption>
        </figure>
      ))}
      <figure className="space-y-2">
        <TooltipChart single>
          <ChartTooltipContent indicator="line" />
        </TooltipChart>
        <figcaption className="text-xs text-muted-foreground">One series, line indicator</figcaption>
      </figure>
      <figure className="space-y-2">
        <TooltipChart>
          <ChartTooltipContent
            className="min-w-40"
            labelClassName="uppercase"
            labelFormatter={(value) => `${String(value)} 2026`}
            formatter={(value, name) => (
              <span className="flex w-full justify-between gap-4">
                <span className="text-muted-foreground">{String(name)}</span>
                <span className="font-mono">{compact(Number(value))}</span>
              </span>
            )}
          />
        </TooltipChart>
        <figcaption className="text-xs text-muted-foreground">`labelFormatter` and `formatter`</figcaption>
      </figure>
    </div>
  );
}

function StyleAlone() {
  return (
    <div data-chart="chart-demo-legend" className="flex items-center gap-4 text-sm">
      <ChartStyle id="chart-demo-legend" config={themedConfig} />
      <span className="flex items-center gap-1.5">
        <span className="size-3 rounded-sm bg-(--color-views)" aria-hidden />
        Page views
      </span>
      <span className="flex items-center gap-1.5">
        <span className="size-3 rounded-sm bg-(--color-clicks)" aria-hidden />
        Clicks
      </span>
    </div>
  );
}

const emptyConfig = { views: { label: 'Page views', color: 'hsl(246 70% 62%)' } } satisfies ChartConfig;

function Empty() {
  return (
    <ChartContainer config={emptyConfig} className="max-h-56 w-full max-w-2xl">
      <BarChart accessibilityLayer data={[]}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="month" tickLine={false} axisLine={false} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="views" fill="var(--color-views)" radius={4} />
      </BarChart>
    </ChartContainer>
  );
}

export default defineDemo({
  entry: '@publikit/ui/chart',
  title: 'Chart',
  description:
    'A themed frame for Recharts: the config names each series and sets its colour as a `--color-<key>` variable; tooltip and legend read their labels from it.',
  covers: ['ChartContainer', 'ChartTooltip', 'ChartTooltipContent', 'ChartLegend', 'ChartLegendContent', 'ChartStyle'],
  stories: [
    { name: 'Bar', description: 'Hover a month for the tooltip.', render: BarStory },
    { name: 'Line', description: 'Legend on top, tooltip with the line indicator.', render: LineStory },
    { name: 'Area', description: 'Stacked, tooltip with the dashed indicator.', render: AreaStory },
    { name: 'Pie', description: '`nameKey` maps slices to config entries.', render: PieStory },
    {
      name: 'Themed colours and icons',
      description: 'A colour per theme through `theme`, and an `icon` in place of the legend and tooltip swatch.',
      render: ThemedColorsAndIcons,
    },
    {
      name: 'Tooltip content',
      description:
        'Each tooltip starts open on the second bar: the three indicators, no label, no indicator, a single series, and custom formatters.',
      render: TooltipVariants,
    },
    {
      name: 'ChartStyle alone',
      description: 'The colour variables scoped to any element with a matching `data-chart`, here a hand-made legend.',
      render: StyleAlone,
    },
    { name: 'Empty', description: 'No data.', render: Empty },
  ],
});
