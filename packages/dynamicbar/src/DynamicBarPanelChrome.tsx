import type { ReactNode } from 'react';
import { GlassLayer } from '@publikit/liquid-glass';
import { cn } from '@publikit/utils';
import { dynamicBarGlassFallbackClassName, dynamicBarGlassProps } from './glass';
import { DynamicBarPanelHalo } from './DynamicBarPanelHalo';
import { syncDynamicBarOrbitPhase } from './orbitPhase';
import {
  dynamicBarBorderClassName,
  dynamicBarHaloClassName,
  dynamicBarPanelBodyClassName,
  dynamicBarPanelGlowClassName,
  dynamicBarRingClassName,
  type DynamicBarTone,
} from './tones';

/**
 * The shell grows from the capsule to the panel over a still page: the page is pictured once,
 * this much wider than the capsule on every side, and the glass reads from that picture as it
 * grows instead of picturing the page again on every frame. Wide enough for a compact capsule
 * opening to one side (`w-80`) and for a tall panel; past it the glass pictures the page again.
 */
const PANEL_GLASS_SLACK = { x: 288, y: 640 };

/**
 * The open island: the capsule's halo, orbiting border and liquid glass at panel size.
 * Render as the only child of a `dynamicBarPanelPopupClassName` popup; the
 * shell grows from the capsule rect (see `.dynamicbar-panel-shell` in `styles.css`).
 */
export function DynamicBarPanelChrome({
  tone,
  children,
  className,
}: {
  tone: DynamicBarTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <>
      <div aria-hidden className="dynamicbar-panel-shell pointer-events-none">
        <span
          className={cn('absolute inset-x-0 -inset-y-4 -z-10 rounded-[2.5rem] opacity-60 blur-xl', dynamicBarHaloClassName[tone])}
        />
        <span
          ref={syncDynamicBarOrbitPhase}
          className={cn(
            'absolute inset-0 rounded-[inherit] animate-dynamicbar-orbit',
            dynamicBarRingClassName,
            dynamicBarBorderClassName[tone],
          )}
        />
        <span className={cn('absolute inset-px rounded-[inherit]', dynamicBarPanelGlowClassName[tone])} />
        <div data-glass-host="" className={cn('absolute inset-px rounded-[inherit]', dynamicBarGlassFallbackClassName)}>
          <GlassLayer {...dynamicBarGlassProps} slack={PANEL_GLASS_SLACK} />
        </div>
        <div className="absolute inset-px overflow-hidden rounded-[inherit]">
          <DynamicBarPanelHalo tone={tone} />
        </div>
      </div>
      <div className={cn('relative p-[calc(0.5rem+1px)]', dynamicBarPanelBodyClassName, className)}>{children}</div>
    </>
  );
}
