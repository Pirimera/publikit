import { stillSource } from '../mediaItems';
import { useMemo } from 'react';
import { cn, pseudoRandomBars } from '@publikit/utils';
import { Clock, Image as ImageIcon } from 'lucide-react';
import { BlurImage } from '@publikit/ui';
import type { VideoControlLabels } from '../labels';
import { VideoPlayer } from '../video-player/VideoPlayer';
import { resolveMediaBlurImage, type ResolveMediaImage } from '../resolveImage';
import type { MediaStageItem } from './MediaStage';

export interface MediaItemSlotProps {
  item: MediaStageItem;
  index: number;
  active: boolean;
  alt: string;
  showAudioVisualization: boolean;
  showDuration: boolean;
  compactControls: boolean;
  muted: boolean;
  autoplayNext?: boolean;
  onAutoplayNextChange?: (value: boolean) => void;
  mediaClassName?: string;
  onMediaClick?: (item: MediaStageItem, index: number) => void;
  resolveImage?: ResolveMediaImage;
  videoLabels?: Partial<VideoControlLabels>;
}

/** Renders a single media item (audio, video, or image) */
export function MediaItemSlot({
  item,
  index,
  active,
  alt,
  showAudioVisualization,
  showDuration,
  compactControls,
  muted,
  autoplayNext,
  onAutoplayNextChange,
  mediaClassName,
  onMediaClick,
  resolveImage,
  videoLabels,
}: MediaItemSlotProps) {
  const playable = item?.type === 'audio' || item?.type === 'video';
  const audioBarHeights = useMemo(() => pseudoRandomBars(12, 10, 40), []);

  if (!item?.type) return null;

  return (
    <div
      className={cn("relative aspect-video overflow-hidden bg-surface-1 rounded-lg", mediaClassName)}
    >
      {item.type === 'audio' && showAudioVisualization && !item.url ? (
        <div className="flex h-full items-center justify-center bg-gradient-to-br from-purple-500/10 to-purple-600/5">
          <div className="flex items-end gap-1">
            {audioBarHeights.map((height, i) => (
              <div key={i} className="w-1 rounded-full bg-purple-500/60 dark:bg-purple-400/60" style={{ height: `${height}px` }} />
            ))}
          </div>
        </div>
      ) : playable ? (
        <VideoPlayer
          src={active ? item.url || '' : ''}
          kind={item.type === 'audio' ? 'audio' : 'video'}
          tracks={item.tracks}
          crossOrigin={item.crossOrigin}
          poster={item.thumbnail}
          alt={alt}
          muted={muted}
          playOnHover={compactControls && item.type === 'video'}
        >
          {compactControls ? (
            <VideoPlayer.CompactControls />
          ) : (
            <VideoPlayer.Controls
              autoplay={autoplayNext}
              onAutoplayChange={onAutoplayNextChange}
              labels={videoLabels}
            />
          )}
        </VideoPlayer>
      ) : (
        <BlurImage
          {...resolveMediaBlurImage({
            src: stillSource(item),
            resolveImage,
            preset: 'card',
          })}
          alt={alt}
          className="h-full w-full object-cover"
          fallback={<ImageIcon className="h-12 w-12 text-muted-foreground/40" />}
        />
      )}
      {onMediaClick && (!playable || !item.url) && (
        <button
          type="button"
          aria-label={alt}
          className="absolute inset-0 rounded-lg focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          onClick={() => onMediaClick(item, index)}
        />
      )}
      {showDuration && item.duration && (!playable || !item.url) && (
        <div className="pointer-events-none absolute bottom-2 end-2 flex items-center gap-1 rounded bg-background/80 px-1.5 py-0.5 text-xs font-medium backdrop-blur-sm z-10">
          <Clock className="h-3 w-3" />{item.duration}
        </div>
      )}
    </div>
  );
}
