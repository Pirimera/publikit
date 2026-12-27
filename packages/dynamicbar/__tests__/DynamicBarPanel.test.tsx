import { describe, expect, it, vi } from 'bun:test';
import { fireEvent, render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { Home, Phone, Radio } from 'lucide-react';
import type { LiveActivity } from '@publikit/live-activity';
import { DynamicBarPanel } from '../src/DynamicBarPanel';

async function expectNoSeriousViolations(container: HTMLElement) {
  const results = await axe.run(container, { rules: { region: { enabled: false } } });
  const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serious).toEqual([]);
}

const labels = {
  now: 'Now',
  next: 'Next',
  recent: 'Recent',
  filter: 'Filter pages',
  empty: 'No matching pages',
};

const pages = [
  { id: 'home', path: '/home', label: 'Home', icon: Home },
  { id: 'tasks', path: '/tasks', label: 'Tasks', icon: Home },
];

describe('DynamicBarPanel', () => {
  const base = {
    locale: 'en', activities: [], countdown: null, recentPages: pages, currentPath: '/home',
    onNavigate: vi.fn(), onClose: vi.fn(),
  };

  it('does not steal focus when rendered inline', () => {
    render(<DynamicBarPanel {...base} />);
    expect(screen.getByLabelText(labels.filter)).not.toHaveFocus();
  });

  it('does not navigate while an input method is composing text', () => {
    const onNavigate = vi.fn();
    render(<DynamicBarPanel {...base} onNavigate={onNavigate} />);
    const field = screen.getByLabelText(labels.filter);
    fireEvent.keyDown(field, { key: 'Enter', isComposing: true });
    fireEvent.keyDown(field, { key: 'Enter', keyCode: 229 });
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it('skips invalid countdowns without taking down the rest of the panel', () => {
    render(<DynamicBarPanel {...base} countdown={{ id: 'invalid', title: 'Broken', startsAt: 'unknown' }} />);
    expect(screen.queryByText('Broken')).toBeNull();
    expect(screen.getByText('Tasks')).toBeVisible();
  });

  it('clamps percentages and skips invalid elapsed times and non-finite progress', () => {
    const activity = { id: 'a', title: 'Upload', priority: 10, tone: 'primary' as const, icon: Radio };
    const { container } = render(<DynamicBarPanel {...base} activities={[
      { ...activity, progress: 125, since: 'invalid' },
      { ...activity, id: 'b', progress: -3 },
      { ...activity, id: 'c', progress: NaN },
    ]} />);
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByText('0%')).toBeInTheDocument();
    expect(screen.queryByText('NaN%')).toBeNull();
    expect(container.querySelector('time')).toBeNull();
  });

  it('uses a single scroll surface for both activities and recent pages', () => {
    const { container } = render(<DynamicBarPanel {...base} activities={[
      { id: 'a', title: 'Call', priority: 10, tone: 'primary', icon: Phone },
    ]} />);
    const viewport = container.querySelector('[data-slot="scroll-area-viewport"]');
    expect(viewport).toContainElement(screen.getByText('Call'));
    expect(viewport).toContainElement(screen.getByText('Tasks'));
  });

  it('filters recent pages and opens the first match on Enter', () => {
    const onNavigate = vi.fn();
    render(
      <DynamicBarPanel
        locale="en"
        labels={labels}
        activities={[]}
        countdown={null}
        recentPages={pages}
        currentPath="/other"
        onNavigate={onNavigate}
        onClose={() => undefined}
      />,
    );
    const input = screen.getByLabelText('Filter pages');
    fireEvent.change(input, { target: { value: 'tas' } });
    expect(screen.getByText('Tasks')).toBeInTheDocument();
    expect(screen.queryByText('Home')).not.toBeInTheDocument();
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onNavigate).toHaveBeenCalledWith('/tasks');
  });

  it('hides recents and countdown in expandPanel focus mode', () => {
    const incoming: LiveActivity = {
      id: 'incoming',
      priority: 125,
      tone: 'success',
      icon: Phone,
      title: 'Dana Whitfield',
      expandPanel: true,
      actions: [{ id: 'accept', label: 'Accept', icon: Phone, onSelect: () => undefined }],
    };
    render(
      <DynamicBarPanel
        locale="en"
        labels={labels}
        activities={[incoming]}
        countdown={{ id: 'm', title: 'Review', startsAt: new Date(Date.now() + 60_000).toISOString() }}
        recentPages={pages}
        currentPath="/home"
        onNavigate={() => undefined}
        onClose={() => undefined}
      />,
    );
    expect(screen.getByText('Dana Whitfield')).toBeInTheDocument();
    expect(screen.queryByLabelText('Filter pages')).not.toBeInTheDocument();
    expect(screen.queryByText('Review')).not.toBeInTheDocument();
  });

  it('renders a non-button row when onOpen is missing and announces progress', async () => {
    const broadcast: LiveActivity = {
      id: 'broadcast',
      priority: 75,
      tone: 'live',
      icon: Radio,
      title: 'On air',
      progress: 40,
    };
    const { container } = render(
      <DynamicBarPanel
        locale="en"
        labels={labels}
        activities={[broadcast]}
        countdown={null}
        recentPages={[]}
        currentPath="/home"
        onNavigate={() => undefined}
        onClose={() => undefined}
      />,
    );
    expect(screen.queryByRole('button', { name: /On air/i })).not.toBeInTheDocument();
    expect(screen.getByText('40%')).toHaveClass('sr-only');
    await expectNoSeriousViolations(container);
  });
});
