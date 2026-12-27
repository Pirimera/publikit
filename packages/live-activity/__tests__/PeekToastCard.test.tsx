import { describe, expect, it, vi } from 'bun:test';
import { fireEvent, render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { Bell } from 'lucide-react';
import { PeekToastCard } from '../src/PeekToastCard';

async function expectNoSeriousViolations(container: HTMLElement) {
  const results = await axe.run(container, {
    rules: {
      region: { enabled: false },
    },
  });
  const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serious).toEqual([]);
}

const basePeek = {
  id: 'p1',
  tone: 'primary' as const,
  icon: Bell,
  title: 'Dana Whitfield',
  body: 'Can you look at the budget sheet?',
};

describe('PeekToastCard', () => {
  it('renders a status region when there is no onOpen', async () => {
    const { container } = render(<PeekToastCard peek={basePeek} onDismiss={() => undefined} />);
    expect(screen.getByRole('status')).toHaveTextContent('Dana Whitfield');
    await expectNoSeriousViolations(container);
  });

  it('renders a button that opens and dismisses', async () => {
    const onOpen = vi.fn();
    const onDismiss = vi.fn();
    const { container } = render(
      <PeekToastCard peek={{ ...basePeek, onOpen }} onDismiss={onDismiss} />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Dana Whitfield/i }));
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledTimes(1);
    await expectNoSeriousViolations(container);
  });
});
