import { describe, expect, it } from 'bun:test';
import { playerAdapter } from '../src/video-player/playerAdapter';

describe('playerAdapter', () => {
  it('sends each recognized source to its engine', () => {
    expect(playerAdapter('https://cdn.example/video.m3u8')).toBe('hls');
    expect(playerAdapter('https://cdn.example/video.mpd')).toBe('dash');
    expect(playerAdapter('https://stream.mux.com/abc')).toBe('mux');
    expect(playerAdapter('https://stream.mux.com/abc.m3u8')).toBe('mux');
    expect(playerAdapter('https://cdn.example/video.mp4')).toBe('video');
    expect(playerAdapter('https://cdn.example/theme.mp3')).toBe('audio');
    expect(playerAdapter('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('youtube');
    expect(playerAdapter('https://vimeo.com/123456')).toBe('vimeo');
    expect(playerAdapter('https://fast.wistia.net/embed/iframe/abc1234567')).toBe('wistia');
    expect(playerAdapter('https://customer.cloudflarestream.com/abc/manifest/video.m3u8')).toBe('cloudflare');
    expect(playerAdapter('https://www.twitch.tv/videos/123')).toBe('twitch');
    expect(playerAdapter('https://www.tiktok.com/@name/video/1234567890')).toBe('tiktok');
    expect(playerAdapter('https://open.spotify.com/track/abc')).toBe('spotify');
  });

  it('leaves an unrecognized URL on the file element', () => {
    expect(playerAdapter('https://cdn.example/asset?id=42')).toBe('file');
  });
});
