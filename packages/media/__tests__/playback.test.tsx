import { describe, expect, it, vi } from 'bun:test';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { ContentDetail, MediaCard, MediaStage, VideoPlayer, VideoThumbnail, type ContentItem } from '../src';
import { MediaEnginesContext } from '../src/video-player/engines';

const clip: ContentItem = {
  id: 'clip', name: 'Sunrise', type: 'video', url: '/sunrise.mp4', size: '4 MB',
  createdAt: '2026-12-20T00:00:00Z', tags: [], crossOrigin: 'anonymous',
  tracks: [{ src: '/sunrise.vtt', srcLang: 'tr', label: 'Türkçe', default: true }],
};

describe('playback sources', () => {
  it('keeps a poster-only card out of the native player', () => {
    const { container } = render(<MediaCard item={{ ...clip, url: undefined, thumbnail: '/still.jpg' }} />);
    expect(container.querySelector('video')).toBeNull();
    expect(container.querySelector('[data-slot=video-placeholder] img')?.getAttribute('src')).toBe('/still.jpg');
  });

  it('forwards file options from a top-level card and an explicit detail entry', async () => {
    const { container } = render(<>
      <MediaCard item={clip} />
      <ContentDetail.Root item={{ ...clip, media: { ...clip, url: '/other.mp4' } }}>
        <ContentDetail.Media />
      </ContentDetail.Root>
    </>);
    await act(async () => { await Promise.resolve(); });
    const files = Array.from(container.querySelectorAll('video'));
    expect(files.map(video => video.getAttribute('src'))).toEqual(['/sunrise.mp4', '/other.mp4']);
    for (const file of files) {
      expect(file.preload).toBe('none');
      expect(file.crossOrigin).toBe('anonymous');
      const track = file.querySelector('track');
      expect(track?.kind).toBe('captions');
      expect(track?.getAttribute('src')).toBe('/sunrise.vtt');
      expect(track?.getAttribute('srclang')).toBe('tr');
      expect(track?.hasAttribute('default')).toBe(true);
    }
  });

  it('uses an audio element for an opaque audio URL without treating it as an image', async () => {
    const { container } = render(<MediaStage showThumbnailStrip mediaItems={[
      { type: 'audio', url: '/asset?id=13' }, { type: 'document', url: '/file.pdf' },
    ]} />);
    await act(async () => { await Promise.resolve(); });
    expect(container.querySelector('audio')?.getAttribute('src')).toBe('/asset?id=13');
    expect(container.querySelector('img,video')).toBeNull();
  });

  it('keeps service URLs off the network until the host opts in', () => {
    const src = 'https://vimeo.com/123456';
    const player = <VideoPlayer src={src} alt="Clip" muted />;
    const { container, rerender } = render(player);
    expect(container.querySelector('video,audio,iframe')).toBeNull();
    expect(screen.getByRole('img', { name: 'Clip' })).toBeDefined();
    const vimeo = ({ src }: { src: string }) => <span>{src}</span>;
    rerender(<MediaEnginesContext value={{ vimeo }}>{player}</MediaEnginesContext>);
    expect(screen.getByText(src)).toBeDefined();
    rerender(<VideoPlayer src="https://soundcloud.com/example/test" alt="Unsupported" muted />);
    expect(container.querySelector('video,audio,iframe')).toBeNull();
  });

  it('shows the fallback for streams instead of trying to extract a frame from a playlist', () => {
    render(<VideoThumbnail src="/live.m3u8" fallback={<span>No frame</span>} />);
    expect(screen.getByText('No frame')).toBeDefined();
  });

  it('only mounts the current player and clamps the page when the list shrinks', async () => {
    const stage = (count: number) => <MediaStage showThumbnailStrip alt="Clip"
      mediaItems={[clip, { ...clip, id: 'next', url: '/next.mp4' }].slice(0, count)} />;
    const { container, rerender } = render(stage(2));
    const urls = () => Array.from(container.querySelectorAll('video'), v => v.getAttribute('src'));
    expect(urls()).toEqual(['/sunrise.mp4']);
    fireEvent.click(screen.getByRole('button', { name: 'Clip 2' }));
    expect(urls()).toEqual(['/next.mp4']);
    rerender(stage(1));
    expect(urls()).toEqual(['/sunrise.mp4']);
    rerender(stage(2));
    await act(async () => { await Promise.resolve(); });
    expect(urls()).toEqual(['/sunrise.mp4']);
  });

  it('keeps playback clicks separate from the keyboard-accessible still action', () => {
    const onMediaClick = vi.fn();
    const { container, rerender } = render(<MediaStage mediaItems={[clip]} onMediaClick={onMediaClick} />);
    const video = container.querySelector('video');
    if (!video) throw new Error('Missing active player');
    fireEvent.click(video);
    expect(onMediaClick).not.toHaveBeenCalled();
    const still = { type: 'image', url: '/photo.jpg' };
    rerender(<MediaStage alt="Photo" mediaItems={[still]} onMediaClick={onMediaClick} />);
    fireEvent.click(screen.getByRole('button', { name: 'Photo' }));
    expect(onMediaClick).toHaveBeenCalledWith(still, 0);
  });
});
