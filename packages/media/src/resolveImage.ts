import type { BlurImageProps } from '@publikit/ui';

export type MediaImagePreset = 'placeholder' | 'thumbnail' | 'card' | 'preview';

export interface ResolvedMediaImage {
  src: string;
  /** Responsive candidates when `widths` were requested. */
  srcSet?: string;
}

export type ResolveMediaImage = (
  src: string,
  preset: MediaImagePreset,
  widths?: readonly number[],
) => ResolvedMediaImage | null;

export const DEFAULT_MEDIA_IMAGE_SIZES =
  '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw';

export interface ResolveMediaBlurImageInput {
  src?: string;
  resolveImage?: ResolveMediaImage;
  preset?: Exclude<MediaImagePreset, 'placeholder'>;
  widths?: number[];
  sizes?: string;
  showFallbackBg?: boolean;
}

export type ResolvedMediaBlurImageProps = Pick<
  BlurImageProps,
  'src' | 'lqipSrc' | 'srcSet' | 'sizes' | 'showFallbackBg' | 'containerClassName'
>;

/**
 * Maps a raw URL + host CDN resolver into {@link BlurImage} URL props.
 * Composition stays in the caller (`alt`, `fallback`, `className`).
 */
export function resolveMediaBlurImage({
  src,
  resolveImage,
  preset = 'card',
  widths,
  sizes = DEFAULT_MEDIA_IMAGE_SIZES,
  showFallbackBg = true,
}: ResolveMediaBlurImageInput): ResolvedMediaBlurImageProps {
  const missing = !src || src === '/placeholder.svg';
  if (missing) {
    return {
      src: undefined,
      showFallbackBg,
      containerClassName: 'h-full w-full',
    };
  }

  const main = resolveImage
    ? resolveImage(src, preset, widths?.length ? widths : undefined)
    : null;
  const placeholder = main ? resolveImage?.(src, 'placeholder') : null;

  return {
    src: main?.src ?? src,
    lqipSrc: placeholder?.src,
    srcSet: main?.srcSet,
    sizes,
    showFallbackBg,
    containerClassName: 'h-full w-full',
  };
}
