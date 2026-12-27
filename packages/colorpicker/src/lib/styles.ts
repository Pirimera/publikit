import type { CSSProperties } from 'react';

/**
 * Inset hairline that anti-aliases cleanly on rounded surfaces.
 * Prefer this over `ring-inset` on clipped / overflowing paint layers.
 */
export const HAIRLINE_SHADOW =
  'shadow-[inset_0_0_0_1px_rgba(0,0,0,0.10)] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]';

/** The picker's current color (inherited from its root) over a checkerboard, so alpha shows. */
export const CURRENT_COLOR_SURFACE =
  'bg-[image:linear-gradient(var(--color-picker-color),var(--color-picker-color)),repeating-conic-gradient(#e6e6e6_0%_25%,#ffffff_0%_50%)] bg-[length:auto,8px_8px]';

/** Any CSS color over the same checkerboard, as inline style for a color only known at runtime. */
export function colorSurfaceStyle(color: string): CSSProperties {
  return {
    backgroundImage: `linear-gradient(${color}, ${color}), repeating-conic-gradient(#e6e6e6 0% 25%, #ffffff 0% 50%)`,
    backgroundSize: 'auto, 8px 8px',
  };
}

/**
 * Panel box shared by the popover and the inline variant. Header and footer stay put and the
 * body scrolls, so a short box never cuts the area or the sliders.
 */
const PANEL_SURFACE_CLASS = 'flex min-h-0 w-[268px] max-w-full flex-col overflow-hidden p-0';

/** In the page, the panel is at most a viewport tall. */
export const INLINE_PANEL_CLASS = `${PANEL_SURFACE_CLASS} max-h-[min(36rem,calc(100dvh-1.25rem))]`;

/**
 * The popover is at most as tall as the room on the side it opened on (UI SDK sets
 * `--available-height` after flipping), so it never runs off the viewport.
 */
export const POPOVER_CONTENT_CLASS = `${PANEL_SURFACE_CLASS} max-h-[min(36rem,var(--available-height))] max-w-[min(100vw,var(--available-width,100vw))] shadow-lg`;

/** Section heading above a swatch strip. */
export const SECTION_LABEL_CLASS = 'text-[10px] font-medium uppercase tracking-wide text-muted-foreground';

/** Ghost icon button of the tool rail. */
export const TOOL_BUTTON_CLASS =
  'h-8 w-8 shrink-0 text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground';

/** Low-contrast field look shared by the trigger and panel inputs. */
export const SOFT_FIELD_CLASS =
  'h-7 rounded-md border-transparent bg-muted/40 px-2 text-[11px] shadow-none ring-offset-0 transition-all hover:bg-muted/60 focus-visible:border-primary/50 focus-visible:bg-background focus-visible:ring-1 focus-visible:ring-primary/20 focus-visible:ring-offset-0';
