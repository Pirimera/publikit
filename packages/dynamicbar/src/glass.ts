import type { GlassLayerProps, GlassOptics } from '@publikit/liquid-glass';

/**
 * The CSS glass of the capsule and the panel shell: what shows before the first glass
 * frame, and for good without WebGL2. Once the glass draws, `GlassLayer` drops it from the host.
 */
export const dynamicBarGlassFallbackClassName = 'bg-background/85 backdrop-blur-2xl';

/** Height the glass is shaded for: the capsule's, so the panel shell keeps the capsule's rim as it grows. */
const REST_HEIGHT = 28;

const optics: GlassOptics = {
  tintColor: 'hsl(var(--background))',
  dark: { tintColor: 'hsl(var(--background))', tint: 0.85 },
  saturation: 1.4,
  dispersion: 0,
  // The orbiting border is the only edge and the tone shadow the only shadow: the glass adds neither.
  rim: 0,
  shadow: 0,
};

/**
 * One glass for the capsule and the panel shell, so the shell lands on the capsule without a
 * change in tint or bend: the page behind frosted under the `background` tint, bent only at the
 * rim. It draws no rim light and no shadow of its own; the orbiting border and the shadow layer
 * under it are the edge. It holds content, so it stays still under the pointer. The capsule's label and chrome and
 * the open panel are left out of what it bends.
 */
export const dynamicBarGlassProps: GlassLayerProps = {
  swell: false,
  tint: 0.85,
  blur: 12,
  restHeight: REST_HEIGHT,
  except: '[data-dynamicbar-capsule], .dynamicbar-panel-popup',
  optics,
};
