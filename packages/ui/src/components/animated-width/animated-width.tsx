import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@publikit/utils';

export interface AnimatedWidthProps {
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  /** Allow controls and labels to shrink when the parent has less space than the intrinsic width. */
  constrainContent?: boolean;
}

/**
 * Animates its width to the measured intrinsic width of its content, so
 * swapping children morphs smoothly instead of jumping (CSS cannot
 * transition `width: auto` between two content sizes).
 */
export function AnimatedWidth({ children, className, contentClassName, constrainContent = false }: AnimatedWidthProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState<number>();

  useLayoutEffect(() => {
    const node = contentRef.current;
    if (!node) return;
    if (constrainContent) {
      // Measuring the clamped width would lock a short label in place when
      // a longer one replaces it. Measure at max-content, then let flex shrink.
      const measure = () => {
        node.style.maxWidth = 'none';
        const natural = node.offsetWidth;
        node.style.removeProperty('max-width');
        setWidth(natural);
      };
      measure();
      const changes = new MutationObserver(measure);
      changes.observe(node, { childList: true, characterData: true, subtree: true });
      document.fonts?.addEventListener('loadingdone', measure);
      return () => {
        changes.disconnect();
        document.fonts?.removeEventListener('loadingdone', measure);
      };
    }
    const observer = new ResizeObserver(() => setWidth(node.offsetWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, [constrainContent]);

  return (
    <div
      data-slot="animated-width"
      className={cn(
        'overflow-hidden transition-[width] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none',
        className,
      )}
      style={{ width }}
    >
      <div ref={contentRef} className={cn('w-max', constrainContent && 'max-w-full', contentClassName)}>
        {children}
      </div>
    </div>
  );
}
