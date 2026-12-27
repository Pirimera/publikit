import { afterEach, describe, expect, it } from 'bun:test';
import { cleanup, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { ChartContainer, ChartLegendContent, ChartTooltipContent } from './chart';

afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute('lang');
});

const css = () => document.querySelector('[data-chart] style')?.textContent ?? '';

describe('ChartContainer', () => {
  it('keeps colours with an alpha, and drops what could leave the declaration', () => {
    render(<ChartContainer config={{ a: { color: 'hsl(var(--primary) / 0.5)' }, b: { color: 'oklch(60% 0.2 30 / 50%)' }, c: { color: 'red;} body{display:none' } }}><div /></ChartContainer>);
    expect(css()).toContain('--color-a: hsl(var(--primary) / 0.5);');
    expect(css()).toContain('--color-b: oklch(60% 0.2 30 / 50%);');
    expect(css()).not.toContain('--color-c');
  });

  it('binds the colours to any id', () => {
    const { container } = render(<ChartContainer id={'sales.2026"</style>'} config={{ a: { color: 'red' } }}><div /></ChartContainer>);
    const chart = container.querySelector('[data-chart]');
    const selector = /(\[data-chart=.*\]) \{/.exec(css())?.[1] ?? '';
    expect(chart).toHaveAttribute('data-chart', 'chart-sales.2026"</style>');
    expect(chart?.matches(selector)).toBe(true);
  });
});

describe('ChartLegendContent', () => {
  it('falls back to the names Recharts passes', () => {
    render(<ChartLegendContent payload={[{ value: 'Visits', dataKey: 'visits', color: 'red' }]} />);
    expect(screen.getByText('Visits')).toBeInTheDocument();
  });
});

describe('ChartTooltipContent', () => {
  type Props = ComponentProps<typeof ChartTooltipContent>;
  const tooltip = (props: Partial<Props>) => render(<ChartTooltipContent active {...(props as Props)} />);
  const payload = [{ name: 'Visits', dataKey: 'visits', value: 1234.5, color: 'red', payload: { year: 2024, visits: 1234.5 }, graphicalItemId: 'a' }] as Props['payload'];

  it('heads the tooltip with a numeric axis value, not with the index of a row', () => {
    const { container, rerender } = tooltip({ payload, label: 2024 });
    expect(container.querySelector('.font-medium')).toHaveTextContent('2024');
    rerender(<ChartTooltipContent active {...({ payload, label: 0 } as Props)} />);
    expect(screen.queryByText('0')).toBeNull();
  });

  it('writes numbers in the page’s language', () => {
    // Two languages: one of them can be the machine's own.
    document.documentElement.lang = 'tr';
    tooltip({ payload });
    expect(screen.getByText('1.234,5')).toBeInTheDocument();
    cleanup();
    document.documentElement.lang = 'en';
    tooltip({ payload });
    expect(screen.getByText('1,234.5')).toBeInTheDocument();
  });
});