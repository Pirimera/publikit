import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'bun:test';
import { ActivityPresence, ActivityTypingIndicator } from '../src';

describe('ActivityPresence', () => {
  it('names everyone viewing and folds the rest into +N', () => {
    render(<ActivityPresence actors={[{ name: 'Ada' }, { name: 'Bo' }, { name: 'Cy' }, { name: 'Di' }]} max={2} />);
    expect(screen.getByRole('img', { name: 'Ada, Bo, Cy, and Di are viewing' })).toBeInTheDocument();
    expect(screen.getByText('+2')).toBeInTheDocument();
  });

  it('renders nothing while nobody else is here', () => {
    const { container } = render(<ActivityPresence actors={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('ActivityTypingIndicator', () => {
  it('keeps an empty status region and says who is typing', () => {
    const { rerender } = render(<ActivityTypingIndicator names={[]} />);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();

    rerender(<ActivityTypingIndicator names={['Ada']} />);
    expect(screen.getByRole('status')).toHaveTextContent('Ada is typing…');
    rerender(<ActivityTypingIndicator names={['Ada', 'Bo']} />);
    expect(screen.getByRole('status')).toHaveTextContent('Ada and Bo are typing…');
    rerender(<ActivityTypingIndicator names={['Ada', 'Bo', 'Cy']} />);
    expect(screen.getByRole('status')).toHaveTextContent('Several people are typing…');
  });
});
