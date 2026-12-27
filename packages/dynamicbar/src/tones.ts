import type { LiveActivityTone } from '@publikit/live-activity';
import { cn } from '@publikit/utils';

export type DynamicBarTone = LiveActivityTone | 'brand';

/**
 * Orbiting border per tone — literal classes so Tailwind can see them. The arc between the
 * bright ends rests at a faint tone, never transparent: the border is the glass's only edge.
 */
export const dynamicBarBorderClassName: Record<DynamicBarTone, string> = {
  brand:
    'bg-[conic-gradient(from_var(--dynamicbar-angle),hsl(var(--primary)),hsl(var(--secondary)/0.8)_18%,hsl(var(--primary)/0.22)_35%,hsl(var(--primary)/0.22)_65%,hsl(var(--tertiary)/0.8)_82%,hsl(var(--primary)))]',
  primary:
    'bg-[conic-gradient(from_var(--dynamicbar-angle),hsl(var(--primary)),hsl(var(--tertiary)/0.7)_18%,hsl(var(--primary)/0.22)_35%,hsl(var(--primary)/0.22)_65%,hsl(var(--primary)/0.7)_82%,hsl(var(--primary)))]',
  success:
    'bg-[conic-gradient(from_var(--dynamicbar-angle),hsl(var(--success)),hsl(var(--success)/0.5)_18%,hsl(var(--success)/0.22)_35%,hsl(var(--success)/0.22)_65%,hsl(var(--success)/0.5)_82%,hsl(var(--success)))]',
  live: 'bg-[conic-gradient(from_var(--dynamicbar-angle),hsl(var(--destructive)),hsl(var(--destructive)/0.5)_18%,hsl(var(--destructive)/0.22)_35%,hsl(var(--destructive)/0.22)_65%,hsl(var(--destructive)/0.5)_82%,hsl(var(--destructive)))]',
  warning:
    'bg-[conic-gradient(from_var(--dynamicbar-angle),hsl(var(--warning)),hsl(var(--warning)/0.5)_18%,hsl(var(--warning)/0.22)_35%,hsl(var(--warning)/0.22)_65%,hsl(var(--warning)/0.5)_82%,hsl(var(--warning)))]',
};

/**
 * Cuts an orbiting border down to its 1px ring: nothing of it shows through the glass it
 * frames, and it can lie over that glass (the capsule's swells under the pointer and carries
 * its border with it).
 */
export const dynamicBarRingClassName =
  'p-px [mask:linear-gradient(#000_0_0)_content-box_exclude,linear-gradient(#000_0_0)]';

export const dynamicBarHaloClassName: Record<DynamicBarTone, string> = {
  brand: 'bg-[radial-gradient(closest-side,hsl(var(--primary)/0.35),hsl(var(--secondary)/0.12)_60%,transparent)]',
  primary: 'bg-[radial-gradient(closest-side,hsl(var(--primary)/0.4),transparent)]',
  success: 'bg-[radial-gradient(closest-side,hsl(var(--success)/0.4),transparent)]',
  live: 'bg-[radial-gradient(closest-side,hsl(var(--destructive)/0.45),transparent)]',
  warning: 'bg-[radial-gradient(closest-side,hsl(var(--warning)/0.45),transparent)]',
};

/**
 * Drop shadow and soft tone glow under the expanded panel's glass. A layer of its own:
 * the glass host gives up its own shadow once the glass draws.
 */
export const dynamicBarPanelGlowClassName: Record<DynamicBarTone, string> = {
  brand: 'shadow-[0_24px_60px_-20px_rgb(0_0_0/0.85),0_0_48px_-14px_hsl(var(--primary)/0.28)]',
  primary: 'shadow-[0_24px_60px_-20px_rgb(0_0_0/0.85),0_0_48px_-14px_hsl(var(--primary)/0.35)]',
  success: 'shadow-[0_24px_60px_-20px_rgb(0_0_0/0.85),0_0_48px_-14px_hsl(var(--success)/0.35)]',
  live: 'shadow-[0_24px_60px_-20px_rgb(0_0_0/0.85),0_0_48px_-14px_hsl(var(--destructive)/0.35)]',
  warning: 'shadow-[0_24px_60px_-20px_rgb(0_0_0/0.85),0_0_48px_-14px_hsl(var(--warning)/0.35)]',
};

/** Soft top glow behind the expanded panel (matches capsule halo language). */
export const dynamicBarPanelHaloClassName: Record<DynamicBarTone, string> = {
  brand: 'bg-[radial-gradient(ellipse_at_top,hsl(var(--primary)/0.32),hsl(var(--secondary)/0.1)_45%,transparent_70%)]',
  primary: 'bg-[radial-gradient(ellipse_at_top,hsl(var(--primary)/0.4),transparent_70%)]',
  success: 'bg-[radial-gradient(ellipse_at_top,hsl(var(--success)/0.4),transparent_70%)]',
  live: 'bg-[radial-gradient(ellipse_at_top,hsl(var(--destructive)/0.4),transparent_70%)]',
  warning: 'bg-[radial-gradient(ellipse_at_top,hsl(var(--warning)/0.4),transparent_70%)]',
};

/**
 * Shell chrome for the expanded panel. Motion lives in `styles.css`
 * (`.dynamicbar-panel-popup`) so it can override the shared popover fade.
 */
export const dynamicBarPanelMotionClassName = 'dynamicbar-panel-popup rounded-[1.75rem] outline-none';

/** Wrap popup children so the shell can morph before the body appears. */
export const dynamicBarPanelBodyClassName = 'dynamicbar-panel-body';

/**
 * Class list for the PopoverContent / popup that hosts `DynamicBarPanelChrome`.
 * The popup itself is transparent at its final size; the glass, halo and
 * orbit border live in `DynamicBarPanelChrome`, whose shell grows from the capsule.
 */
export function dynamicBarPanelPopupClassName(className?: string): string {
  return cn(
    'relative z-[100] w-80 max-w-[min(100%,100dvw-1rem)] border-0 bg-transparent p-0 text-foreground shadow-none backdrop-blur-none',
    dynamicBarPanelMotionClassName,
    className,
  );
}
