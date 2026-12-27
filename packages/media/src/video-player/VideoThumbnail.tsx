import { useState, useEffect, type ReactNode } from 'react';
import { playerAdapter } from './playerAdapter';
import { Video } from 'lucide-react';
import { cn } from '@publikit/utils';
const DEFAULT_VIDEO_THUMBNAIL_ALT = 'Video thumbnail';

interface VideoThumbnailProps {
  src: string;
  alt?: string;
  className?: string;
  seekTime?: number; // Time in seconds to capture the frame (default: 1)
  fallback?: ReactNode | string;
}

interface CaptureResult {
  src: string;
  url: string | null;
  seekTime: number;
}

/**
 * Extracts and displays a thumbnail from a video's first frame
 * Uses HTML5 video element and canvas to capture a frame
 */
export function VideoThumbnail({
  src,
  alt,
  className,
  seekTime = 1,
  fallback
}: VideoThumbnailProps) {
  const imageAlt = alt ?? DEFAULT_VIDEO_THUMBNAIL_ALT;
  // The capture result carries the source it belongs to, so a new src renders
  // as loading again without an effect resetting state first.
  const [capture, setCapture] = useState<CaptureResult | null>(null);
  // Each capture downloads part of the video: a grid starts it only for thumbnails near the viewport.
  const [nearViewport, setNearViewport] = useState(() => typeof IntersectionObserver === 'undefined');
  const [placeholder, setPlaceholder] = useState<HTMLDivElement | null>(null);

  const adapter = src.trim() && playerAdapter(src);
  const isFile = adapter === 'file' || adapter === 'video';
  const current = capture?.src === src && capture.seekTime === seekTime ? capture : null;

  useEffect(() => {
    if (nearViewport || !placeholder) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setNearViewport(true);
        observer.disconnect();
      },
      { rootMargin: '200px' },
    );
    observer.observe(placeholder);
    return () => observer.disconnect();
  }, [nearViewport, placeholder]);

  useEffect(() => {
    if (!isFile || !nearViewport) return;
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.muted = true;
    video.preload = 'metadata';

    function release() {
      video.onloadedmetadata = video.onloadeddata = video.onseeked = video.onerror = null;
      if (video.hasAttribute('src')) {
        video.removeAttribute('src');
        video.load();
      }
    }

    function finish(url: string | null) {
      release();
      setCapture({ src, seekTime, url });
    }

    function captureFrame() {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx || !video.videoWidth || !video.videoHeight) return finish(null);
        const scale = Math.min(1, 960 / Math.max(video.videoWidth, video.videoHeight));
        canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
        canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        finish(canvas.toDataURL('image/jpeg', 0.8));
      } catch {
        finish(null);
      }
    }

    video.onloadedmetadata = () => {
      if (seekTime > 0 && seekTime < video.duration && video.currentTime !== seekTime) {
        video.onseeked = captureFrame;
        video.currentTime = seekTime;
      } else {
        video.onloadeddata = captureFrame;
        // Some browsers stop at metadata until a frame is explicitly requested.
        video.preload = 'auto';
      }
    };
    video.onerror = () => finish(null);
    video.src = src;
    return release;
  }, [isFile, src, seekTime, nearViewport]);

  // Helper to render fallback - handle both string URLs and ReactNode
  const renderFallback = () => {
    if (typeof fallback === 'string' && fallback) {
      return (
        <img
          src={fallback}
          alt={imageAlt}
          className={cn("object-cover", className)}
        />
      );
    }
    if (fallback) return <>{fallback}</>;
    return (
      <div className={cn("flex items-center justify-center bg-surface-2", className)}>
        <Video className="h-8 w-8 text-muted-foreground/40" />
      </div>
    );
  };

  // Show fallback for errors or when no src
  if (!isFile) {
    return renderFallback();
  }

  // Show loading state
  if (!current) {
    return (
      <div ref={setPlaceholder} className={cn("flex items-center justify-center bg-surface-2 animate-pulse", className)}>
        <Video className="h-8 w-8 text-muted-foreground/40" />
      </div>
    );
  }

  return current.url ? (
    <img src={current.url} alt={imageAlt} className={cn('object-cover', className)} />
  ) : renderFallback();
}
