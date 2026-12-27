import { describe, expect, it, vi } from 'bun:test';
import { fireEvent, render, screen } from '@testing-library/react';
import { MediaCard, type ContentItem } from '../src';

const item: ContentItem = {
  id: 'n1',
  name: 'harbour.jpg',
  title: 'Storm closes the harbour',
  type: 'image',
  thumbnail: 'https://cdn.example/harbour.jpg',
  size: '2.4 MB',
  resolution: '1920×1080',
  createdAt: '2026-11-02T08:00:00Z',
  tags: ['weather', 'port', 'coast'],
  media: [
    { id: 'm1', type: 'image', url: 'https://cdn.example/harbour.jpg' },
    { id: 'm2', type: 'video', url: 'https://cdn.example/harbour.mp4' },
  ],
};

describe('MediaCard', () => {
  it.each(['full', 'tile'] as const)('%s: selects through the title button with the view state', (variant) => {
    const onSelect = vi.fn();
    const { container } = render(
      <MediaCard
        item={item}
        variant={variant}
        selected
        onSelect={onSelect}
        controlProps={{ 'aria-keyshortcuts': 'Shift+ArrowRight' }}
      />,
    );
    const button = screen.getByRole('button', { name: 'Storm closes the harbour' });
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(button).toHaveAttribute('aria-keyshortcuts', 'Shift+ArrowRight');
    expect(button).toHaveAttribute('data-slot', 'media-card-control');
    expect(container.querySelector('[data-slot="media-card"]')).toHaveAttribute('data-variant', variant);
    fireEvent.click(button);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('is read-only without a select handler', () => {
    render(<MediaCard item={item} variant="tile" />);
    expect(screen.queryByRole('button', { name: 'Storm closes the harbour' })).toBeNull();
    expect(screen.getByText('Storm closes the harbour')).toBeInTheDocument();
  });

  it('tile: shows two tags after the host badges, skipping the ones they cover', () => {
    render(
      <MediaCard item={item} variant="tile" badges={<span>AI: weather</span>} excludeTags={['weather']} />,
    );
    expect(screen.getByText('AI: weather')).toBeInTheDocument();
    expect(screen.queryByText('weather')).toBeNull();
    expect(screen.getByText('port')).toBeInTheDocument();
    expect(screen.getByText('coast')).toBeInTheDocument();
  });

  it('tile: counts the videos on the poster with the host label', () => {
    render(<MediaCard item={item} variant="tile" mediaLabels={{ videoCount: (count) => `${count} clips` }} />);
    expect(screen.getByText('1 clips')).toBeInTheDocument();
  });

  it('applies the tone classes, and selection overrides the border', () => {
    const { container, rerender } = render(
      <MediaCard item={item} variant="tile" toneClassName="border-red-600 bg-red-500/10" />,
    );
    const card = container.querySelector('[data-slot="media-card"]');
    expect(card).toHaveClass('border-red-600', 'bg-red-500/10');

    rerender(<MediaCard item={item} variant="tile" toneClassName="border-red-600 bg-red-500/10" selected />);
    expect(card).toHaveClass('border-primary', 'bg-red-500/10');
    expect(card).not.toHaveClass('border-red-600');
  });

  it('full: keeps the actions out of the select button', () => {
    render(
      <MediaCard
        item={item}
        onSelect={() => undefined}
        actions={[{ id: 'save', label: 'Save', onAction: () => undefined }]}
      />,
    );
    const title = screen.getByRole('button', { name: 'Storm closes the harbour' });
    expect(title.contains(screen.getByRole('button', { name: 'Save' }))).toBe(false);
  });
});
