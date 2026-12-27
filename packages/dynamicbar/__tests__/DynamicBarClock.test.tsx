import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { renderToString } from 'react-dom/server';
import { render, screen } from '@testing-library/react';
import { LIVE_COUNTDOWN_GRACE_MS } from '@publikit/live-activity';
import { DynamicBarClock } from '../src/DynamicBarClock';

describe('DynamicBarClock', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-06T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('uses stable server markup until the reader clock is available', () => {
    const markup = renderToString(<DynamicBarClock locale="en" focused countdown={null} layout="inline" />);
    expect(markup).toContain('--:--');
    expect(markup).not.toContain('dateTime=');
  });

  it('only exposes the event as a button when it has an action', () => {
    const countdown = { id: 'm', title: 'Team call', startsAt: Date.now() + 60_000 };
    const { rerender } = render(<DynamicBarClock locale="en" focused countdown={countdown} layout="inline" />);
    expect(screen.queryByRole('button')).toBeNull();
    rerender(<DynamicBarClock locale="en" focused countdown={{ ...countdown, onOpen: vi.fn() }} layout="inline" />);
    expect(screen.getByRole('button', { name: /Team call/ })).toBeInTheDocument();
  });

  it('shows the clock when no countdown is near', () => {
    render(<DynamicBarClock locale="en" focused countdown={null} layout="inline" />);
    expect(screen.getByLabelText(/^Date and time .+\d/)).toBeInTheDocument();
  });

  it('morphs into a countdown inside the hour window', () => {
    render(
      <DynamicBarClock
        locale="en"
        focused
        layout="inline"
        countdown={{ id: 'm', title: 'Design review', startsAt: '2026-12-06T12:25:00Z' }}
      />,
    );
    expect(screen.getByText('Design review')).toBeInTheDocument();
  });

  it('keeps starting-now through the shared grace window', () => {
    const startsAt = new Date(Date.now() - LIVE_COUNTDOWN_GRACE_MS / 2).toISOString();
    render(
      <DynamicBarClock
        locale="en"
        focused
        layout="inline"
        countdown={{ id: 'm', title: 'Design review', startsAt }}
        labels={{ startingNow: 'Now' }}
      />,
    );
    expect(screen.getByText('Now')).toBeInTheDocument();
    expect(screen.getByText('Design review')).toBeInTheDocument();
  });
});
