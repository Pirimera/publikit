import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@publikit/utils';

export interface BlurImageClassNames {
  root?: string;
  placeholder?: string;
  image?: string;
  fallback?: string;
}

export interface BlurImageProps {
  /** Main image URL. Empty / missing + no `fallback` renders nothing. */
  src?: string;
  /** Low-quality placeholder shown blurred until the main image loads. */
  lqipSrc?: string;
  alt: string;
  srcSet?: string;
  sizes?: string;
  className?: string;
  containerClassName?: string;
  classNames?: BlurImageClassNames;
  /** Shown when `src` is missing or the image fails to load. */
  fallback?: ReactNode;
  /** Surface behind `fallback` (ignored when `fallback` is omitted). */
  showFallbackBg?: boolean;
}

export function BlurImage({
  src,
  lqipSrc,
  alt,
  srcSet,
  sizes,
  className,
  containerClassName,
  classNames,
  fallback,
  showFallbackBg = true,
}: BlurImageProps) {
  // The outcome belongs to one image: another `src` or `srcSet` starts over.
  const source = `${src ?? ''} ${srcSet ?? ''}`;
  const [outcome, setOutcome] = useState<{ source: string; status: 'loaded' | 'error' } | null>(null);
  const status = outcome?.source === source ? outcome.status : 'loading';
  const isLoaded = status === 'loaded';
  const imageRef = useRef<HTMLImageElement>(null);

  // An image that finished before React attached (server rendering) sends no load event.
  useEffect(() => {
    const image = imageRef.current;
    if (!image?.complete || !image.currentSrc) return undefined;
    if (image.naturalWidth > 0) {
      setOutcome({ source, status: 'loaded' });
      return undefined;
    }
    let stale = false;
    image.decode().then(
      () => { if (!stale) setOutcome({ source, status: 'loaded' }); },
      () => { if (!stale) setOutcome({ source, status: 'error' }); },
    );
    return () => { stale = true; };
  }, [source]);

  const showFallback = status === 'error' || !src;

  if (showFallback) {
    if (!fallback) return null;
    return (
      <div
        className={cn(
          'flex items-center justify-center',
          showFallbackBg && 'bg-surface-2',
          classNames?.fallback,
          classNames?.root,
          containerClassName,
          className,
        )}
        data-slot="blur-image-fallback"
      >
        {fallback}
      </div>
    );
  }

  const useLqip = Boolean(lqipSrc);

  return (
    <div
      className={cn('relative h-full w-full overflow-hidden', classNames?.root, containerClassName)}
      data-slot="blur-image"
      data-loaded={isLoaded}
    >
      {useLqip ? (
        <img
          src={lqipSrc}
          alt=""
          aria-hidden="true"
          className={cn(
            'absolute inset-0 h-full w-full object-cover',
            'scale-110 blur-lg transition-opacity duration-300',
            isLoaded ? 'opacity-0' : 'opacity-100',
            classNames?.placeholder,
            className,
          )}
          data-slot="blur-image-placeholder"
        />
      ) : null}

      <img
        ref={imageRef}
        src={src}
        srcSet={srcSet}
        sizes={srcSet ? sizes : undefined}
        alt={alt}
        loading="lazy"
        decoding="async"
        onLoad={() => setOutcome({ source, status: 'loaded' })}
        onError={() => setOutcome({ source, status: 'error' })}
        className={cn(
          'h-full w-full object-cover',
          useLqip && 'transition-opacity duration-300',
          useLqip ? (isLoaded ? 'opacity-100' : 'opacity-0') : undefined,
          classNames?.image,
          className,
        )}
        data-slot="blur-image-img"
      />
    </div>
  );
}
