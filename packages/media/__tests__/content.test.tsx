import { describe, expect, it, vi } from 'bun:test';
import { render, screen } from '@testing-library/react';
import { Newspaper, ListTodo } from 'lucide-react';
import { BlurImage } from '@publikit/ui';
import {
  ContentActions,
  DEFAULT_CONTENT_TYPE_CHROME,
  MediaBadges,
  extractMediaCounts,
  mergeContentTypeChrome,
  resolveContentTypeVisual,
  resolveMediaBlurImage,
} from '../src';

describe('extractMediaCounts', () => {
  it('counts the item media by kind, untyped as images', () => {
    expect(
      extractMediaCounts({
        media: [{ type: 'video' }, { type: 'image' }, { type: 'graphic' }, { type: 'pdf' }, { type: 'audio' }, { type: '' }],
      }),
    ).toEqual({ images: 2, videos: 1, graphics: 1, audio: 1, documents: 1 });
  });

  it('takes a single media item and no media', () => {
    expect(extractMediaCounts({ media: { type: 'video' } }).videos).toBe(1);
    expect(extractMediaCounts({})).toEqual({ images: 0, videos: 0, graphics: 0, audio: 0, documents: 0 });
  });
});

describe('content type chrome', () => {
  it('adds a host kind on top of the defaults, filling gaps from document', () => {
    const chrome = mergeContentTypeChrome({ news: { icon: Newspaper } });
    const news = resolveContentTypeVisual(chrome, 'news');
    expect(news.icon).toBe(Newspaper);
    expect(news.badge).toBe(DEFAULT_CONTENT_TYPE_CHROME.document.badge);
    expect(resolveContentTypeVisual(chrome, 'video')).toBe(DEFAULT_CONTENT_TYPE_CHROME.video);
  });

  it('draws an unknown kind like a document', () => {
    for (const type of ['podcast', 'constructor', '__proto__']) {
      expect(resolveContentTypeVisual(DEFAULT_CONTENT_TYPE_CHROME, type)).toBe(DEFAULT_CONTENT_TYPE_CHROME.document);
    }
  });
});

describe('ContentActions', () => {
  it('places host actions after the built-in ones and before delete', () => {
    render(
      <ContentActions
        onEdit={() => undefined}
        onDelete={() => undefined}
        extraActions={[{ id: 'task', icon: ListTodo, label: 'Task', onClick: () => undefined }]}
      />,
    );
    const names = screen.getAllByRole('button').map((button) => button.getAttribute('aria-label') ?? button.textContent);
    expect(names).toEqual(['Edit', 'Task', 'Delete']);
  });
});

describe('resolveMediaBlurImage', () => {
  it('uses the host resolver for main and placeholder URLs', () => {
    const resolveImage = vi.fn((src: string, preset: string) => ({ src: `${src}?p=${preset}` }));
    const props = resolveMediaBlurImage({
      src: 'https://cdn/x.jpg',
      resolveImage,
      preset: 'card',
    });
    expect(props.src).toBe('https://cdn/x.jpg?p=card');
    expect(props.lqipSrc).toBe('https://cdn/x.jpg?p=placeholder');
    expect(resolveImage).toHaveBeenCalledWith('https://cdn/x.jpg', 'placeholder');

    render(<BlurImage {...props} alt="X" />);
    expect(screen.getByAltText('X')).toHaveAttribute('src', 'https://cdn/x.jpg?p=card');
  });

  it('falls back to the raw URL without a resolver', () => {
    const props = resolveMediaBlurImage({ src: 'https://example/x.jpg' });
    expect(props.src).toBe('https://example/x.jpg');
    expect(props.lqipSrc).toBeUndefined();
  });
});

describe('MediaBadges', () => {
  it('gives each badge an accessible name with its count', () => {
    render(
      <MediaBadges
        counts={{ images: 3, videos: 0, graphics: 0, audio: 0, documents: 1 }}
        labels={{ images: 'Görseller', badgeCount: (kind, count) => `${kind} (${count})` }}
      />,
    );

    expect(screen.getByRole('img', { name: 'Görseller (3)' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Documents (1)' })).toBeInTheDocument();
  });

  it('shows the text-only icon only for an item without media', () => {
    const none = { images: 0, videos: 0, graphics: 0, audio: 0, documents: 0 };
    const { rerender } = render(<MediaBadges counts={none} />);
    expect(screen.queryByRole('img', { name: 'Text only' })).toBeNull();

    rerender(<MediaBadges counts={none} showTextOnlyIcon />);
    expect(screen.getByRole('img', { name: 'Text only' })).toBeInTheDocument();

    rerender(<MediaBadges counts={{ ...none, images: 1 }} showTextOnlyIcon />);
    expect(screen.queryByRole('img', { name: 'Text only' })).toBeNull();
    expect(screen.getByRole('img', { name: 'Images: 1' })).toBeInTheDocument();
  });
});
