import { useEffect, useRef, type ReactNode, type Ref } from 'react';
import { GlassLayer } from '@publikit/liquid-glass';
import { cn } from '@publikit/utils';
import { dynamicBarGlassFallbackClassName, dynamicBarGlassProps } from './glass';
import type { DynamicBarTone } from './tones';
import { syncDynamicBarOrbitPhase } from './orbitPhase';
import { dynamicBarBorderClassName, dynamicBarHaloClassName, dynamicBarRingClassName } from './tones';

export const dynamicBarTriggerClassName =
  'flex h-full min-w-0 items-center gap-2 rounded-full px-2 [-webkit-app-region:no-drag] [app-region:no-drag] focus-visible:outline-none focus-visible:ring-inset focus-visible:ring-2 focus-visible:ring-ring';

/** Drop shadow under the glass. A layer of its own: the glass host gives up its own shadow once the glass draws. */
const shadowClassName = 'absolute inset-px rounded-full shadow-[0_10px_30px_-12px_rgb(0_0_0/0.8)]';

const glassClassName = cn('absolute inset-px rounded-full', dynamicBarGlassFallbackClassName);

/** The whole capsule answers the pointer, not only the glass under its label. */
const CAPSULE_SELECTOR = '[data-dynamicbar-capsule]';

const contentClassName = 'relative flex h-full min-w-0 items-center gap-1 overflow-hidden rounded-full px-1';

export interface DynamicBarCapsuleProps {
  tone: DynamicBarTone;
  /** Dims and desaturates when the window is unfocused. */
  focused?: boolean;
  /** Header host: tighter chrome + smaller halo so idle fits an icon slot. */
  density?: 'default' | 'compact';
  /**
   * While the expanded panel is open the capsule holds still (no swell under the pointer, no
   * unfocused dim) so the panel shell can grow from — and land back on — this rect.
   * Its chrome (halo, orbit, glass) hides under the panel and returns as the shell
   * lands (`.dynamicbar-capsule-chrome` in `styles.css`); the orbit runs in phase with the shell.
   */
  panelOpen?: boolean;
  /** Accessible name — when set the inner chrome is a `<nav>`. */
  label?: string;
  className?: string;
  capsuleRef?: Ref<HTMLDivElement>;
  children: ReactNode;
}

/**
 * Presentational Dynamic Bar chrome (halo + orbiting border + glass pill).
 * Import `@publikit/dynamicbar/styles.css` once in the host for orbit/label animations.
 */
export function DynamicBarCapsule({
  tone,
  focused = true,
  density = 'default',
  panelOpen = false,
  label,
  className,
  capsuleRef,
  children,
}: DynamicBarCapsuleProps) {
  const compact = density === 'compact';
  const orbitRef = useRef<HTMLSpanElement>(null);
  useEffect(() => syncDynamicBarOrbitPhase(orbitRef.current), [focused, panelOpen]);
  return (
    <div
      ref={capsuleRef}
      data-dynamicbar-capsule=""
      data-panel-open={panelOpen ? '' : undefined}
      className={cn(
        'group/dynamicbar pointer-events-auto relative h-[calc(100%-0.5rem)] max-h-7 min-w-0 max-w-full rounded-full p-px',
        'transition-[opacity,filter] duration-300',
        '[-webkit-app-region:no-drag] [app-region:no-drag]',
        !focused && !panelOpen && 'saturate-50',
        className,
      )}
    >
      <span aria-hidden className="dynamicbar-capsule-chrome pointer-events-none absolute inset-0 rounded-full">
        <span
          className={cn(
            'absolute -z-10 rounded-full opacity-60 blur-md transition-opacity duration-500 group-hover/dynamicbar:opacity-100',
            compact ? 'inset-x-0 -inset-y-1' : 'inset-x-0 -inset-y-3',
            dynamicBarHaloClassName[tone],
          )}
        />
        <span className={shadowClassName} />
        <span data-glass-host="" className={glassClassName}>
          <GlassLayer {...dynamicBarGlassProps} swell={!panelOpen} pull={false} trigger={CAPSULE_SELECTOR} />
          <span
            ref={orbitRef}
            className={cn(
              'absolute -inset-px rounded-full transition-opacity duration-500',
              dynamicBarRingClassName,
              dynamicBarBorderClassName[tone],
              focused || panelOpen ? 'animate-dynamicbar-orbit motion-reduce:animate-none' : 'opacity-40',
            )}
          />
        </span>
      </span>
      {label ? (
        <nav aria-label={label} className={cn(contentClassName, compact && 'gap-0.5 px-0.5')}>
          {children}
        </nav>
      ) : (
        <div className={cn(contentClassName, compact && 'gap-0.5 px-0.5')}>{children}</div>
      )}
    </div>
  );
}
