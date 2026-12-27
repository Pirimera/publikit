import type { ReactNode } from 'react';
import { GlassLayer } from '@publikit/liquid-glass';
import { defineDemo } from '../../kit';

const SCENE = '[data-glass-scene]';

/** Something for clear glass to bend: colour bands with type running under the glass. */
function Scene({ children }: { children: ReactNode }) {
  return (
    <div
      data-glass-scene=""
      className="relative flex min-h-56 flex-wrap items-center justify-center gap-4 overflow-hidden rounded-2xl bg-linear-to-r from-indigo-300 via-sky-100 to-teal-300 p-5 dark:from-indigo-950 dark:via-slate-800 dark:to-teal-950"
    >
      <p
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-6xl font-black tracking-tight whitespace-nowrap text-slate-900/20 dark:text-white/20"
      >
        Liquid glass bends the page
      </p>
      {children}
    </div>
  );
}

const pillClassName =
  'flex h-10 items-center rounded-full border border-white/50 bg-white/90 px-4 text-sm font-semibold text-slate-950 backdrop-blur-md dark:bg-slate-950/90 dark:text-white';

function Materials() {
  return (
    <Scene>
      <div data-glass-host="" className={pillClassName}>
        <GlassLayer backdrop={SCENE} swell={false} surface="clear" look={{ adaptive: true }} />
        Clear
      </div>
      <div data-glass-host="" className={pillClassName}>
        <GlassLayer backdrop={SCENE} swell={false} surface="frosted" look={{ adaptive: true }} />
        Frosted
      </div>
      <div data-glass-host="" className={pillClassName}>
        <GlassLayer backdrop={SCENE} swell={false} surface="hybrid" />
        Hybrid
      </div>
      <div data-glass-host="" className="flex h-10 items-center rounded-full bg-indigo-800 px-4 text-sm font-semibold text-white">
        <GlassLayer material="tinted" swell={false} />
        Tinted
      </div>
    </Scene>
  );
}

function Pointer() {
  return (
    <Scene>
      <button type="button" data-glass-host="" className={pillClassName}>
        <GlassLayer backdrop={SCENE} tint={0.2} blur={2} />
        Hover, press and drag
      </button>
      <button type="button" data-glass-host="" className={pillClassName}>
        <GlassLayer backdrop={SCENE} tint={0.2} blur={2} pull={false} />
        Stays in place
      </button>
    </Scene>
  );
}

function Surface() {
  return (
    <Scene>
      <div
        data-glass-host=""
        className="w-72 max-w-full rounded-3xl border border-white/40 bg-white/90 p-5 text-sm text-slate-950 backdrop-blur-md dark:bg-slate-950/90 dark:text-white"
      >
        <GlassLayer
          backdrop={SCENE}
          swell={false}
          tint={0.6}
          blur={3}
          optics={{ bendMode: 'radial', bendDepth: 0.7, bendCurve: 12, dispersion: 0, light: 0, cursorLight: false }}
        />
        <p className="font-semibold">A panel of glass</p>
        <p className="mt-1">The centre is frosted and the rim bends the image.</p>
      </div>
    </Scene>
  );
}

export default defineDemo({
  entry: '@publikit/liquid-glass',
  title: 'Glass Layer',
  description:
    'Turns a positioned element into liquid glass. The element is the host (`data-glass-host`) and the layer is its first child. The host keeps its own styles without WebGL2.',
  covers: ['GlassLayer'],
  stories: [
    {
      name: 'Materials',
      description:
        'Compare clear, frosted and hybrid surfaces. The tinted material takes its colour from the host.',
      render: Materials,
    },
    {
      name: 'Pointer',
      description: 'A button swells under the pointer and follows a drag. `pull={false}` keeps it in its place.',
      render: Pointer,
    },
    {
      name: 'Surface',
      description: '`swell={false}` with a radial bend: glass that holds content, as a card or a panel does.',
      render: Surface,
    },
  ],
});
