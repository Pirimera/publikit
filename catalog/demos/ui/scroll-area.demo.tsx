import { useRef, useState } from 'react';
import {
  Button,
  SCROLL_AREA_SCROLLBAR_SLOT,
  SCROLL_AREA_VIEWPORT_SLOT,
  ScrollArea,
} from '@publikit/ui';
import { defineDemo, placeholderImage } from '../../kit';

const RELEASES = Array.from({ length: 40 }, (_, index) => `v2.${40 - index}.0`);
const SCROLLBARS = ['overlay', 'always', 'hidden'] as const;
const FADES = [true, false, 't', 'b'] as const;
const COVERS = Array.from({ length: 12 }, (_, index) => ({
  id: index + 1,
  src: placeholderImage(160, 200, `Issue ${index + 1}`, (index * 37) % 360),
}));

function ReleaseList() {
  return (
    <ul className="p-3 text-sm">
      {RELEASES.map((release) => (
        <li key={release} className="border-b py-2 last:border-0">
          {release}
        </li>
      ))}
    </ul>
  );
}

function Vertical() {
  return (
    <ScrollArea className="h-64 w-56 rounded-md border" aria-label="Releases">
      <ReleaseList />
    </ScrollArea>
  );
}

function ScrollbarVisibility() {
  return (
    <div className="flex flex-wrap gap-6">
      {SCROLLBARS.map((scrollbar) => (
        <div key={scrollbar} className="space-y-2">
          <p className="text-sm text-muted-foreground">scrollbar="{scrollbar}"</p>
          <ScrollArea scrollbar={scrollbar} className="h-48 w-48 rounded-md border">
            <ReleaseList />
          </ScrollArea>
        </div>
      ))}
    </div>
  );
}

function Horizontal() {
  return (
    <ScrollArea orientation="horizontal" constrainContentWidth={false} scrollbar="always" className="max-w-lg rounded-md border">
      <div className="flex w-max gap-3 p-3">
        {COVERS.map((cover) => (
          <img key={cover.id} src={cover.src} alt={`Issue ${cover.id} cover`} className="h-40 w-32 rounded-md object-cover" />
        ))}
      </div>
    </ScrollArea>
  );
}

function BothAxes() {
  return (
    <ScrollArea orientation="both" constrainContentWidth={false} fade={false} scrollbar="always" className="h-64 max-w-lg rounded-md border">
      <div className="grid w-max grid-cols-[repeat(12,7rem)] gap-px bg-border text-sm">
        {Array.from({ length: 240 }, (_, index) => (
          <div key={index} className="bg-background px-3 py-2 tabular-nums">
            R{Math.floor(index / 12) + 1} · C{(index % 12) + 1}
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}

function Fade() {
  return (
    <div className="flex flex-wrap gap-6">
      {FADES.map((fade) => (
        <div key={String(fade)} className="space-y-2">
          <p className="text-sm text-muted-foreground">fade={typeof fade === 'string' ? `"${fade}"` : `{${String(fade)}}`}</p>
          <ScrollArea fade={fade} className="h-48 w-40 rounded-md border">
            <ReleaseList />
          </ScrollArea>
        </div>
      ))}
    </div>
  );
}

function ContentWidth() {
  const line = 'projects/sample/documents/annual-reports/a-very-long-file-name-that-does-not-fit.tsx';
  return (
    <div className="flex flex-wrap gap-6">
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">constrainContentWidth (default): content wraps</p>
        <ScrollArea className="h-32 w-56 rounded-md border">
          <p className="p-3 text-sm break-words">{line}</p>
        </ScrollArea>
      </div>
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">constrainContentWidth={'{false}'}: content keeps its width</p>
        <ScrollArea orientation="horizontal" constrainContentWidth={false} scrollbar="always" className="h-32 w-56 rounded-md border">
          <p className="p-3 text-sm whitespace-nowrap">{line}</p>
        </ScrollArea>
      </div>
    </div>
  );
}

function NoOverflow() {
  return (
    <ScrollArea scrollbar="always" className="h-40 w-56 rounded-md border">
      <p className="p-3 text-sm text-muted-foreground">Short content: no scrollbar and no fade.</p>
    </ScrollArea>
  );
}

function ViewportRef() {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState(0);
  const scrollTo = (top: number) => viewportRef.current?.scrollTo({ top, behavior: 'smooth' });
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Button size="sm" variant="outline" onClick={() => scrollTo(0)}>
          Top
        </Button>
        <Button size="sm" variant="outline" onClick={() => scrollTo(viewportRef.current?.scrollHeight ?? 0)}>
          Bottom
        </Button>
        <span className="text-sm text-muted-foreground tabular-nums">scrollTop: {position}</span>
      </div>
      <ScrollArea
        viewportRef={viewportRef}
        className="h-48 w-56 rounded-md border"
        onScrollCapture={() => setPosition(Math.round(viewportRef.current?.scrollTop ?? 0))}
      >
        <ReleaseList />
      </ScrollArea>
    </div>
  );
}

function NativeScrollerHelper() {
  return (
    <div className="max-w-lg space-y-2">
      <div role="group" aria-label="Releases" tabIndex={0} className="flex gap-2 overflow-x-auto no-scrollbar rounded-md border p-2">
        {RELEASES.slice(0, 16).map((release) => (
          <span key={release} className="shrink-0 rounded-full border px-3 py-1 text-xs">
            {release}
          </span>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Slots for scroll helpers: <code>[data-slot="{SCROLL_AREA_VIEWPORT_SLOT}"]</code>,{' '}
        <code>[data-slot="{SCROLL_AREA_SCROLLBAR_SLOT}"]</code>
      </p>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Scroll Area',
  description: 'A scrolling pane with overlay scrollbars instead of the operating system ones, and a fade at the clipped edges.',
  covers: ['ScrollArea', 'SCROLL_AREA_VIEWPORT_SLOT', 'SCROLL_AREA_SCROLLBAR_SLOT'],
  stories: [
    { name: 'Vertical', description: 'The default: scrollbar on hover or scroll, edges faded.', render: Vertical },
    { name: 'Scrollbar visibility', render: ScrollbarVisibility },
    { name: 'Horizontal', render: Horizontal },
    { name: 'Both axes', description: 'For boards and grids that pan; the fade is off.', render: BothAxes },
    { name: 'Fade', render: Fade },
    { name: 'Content width', render: ContentWidth },
    { name: 'No overflow', render: NoOverflow },
    { name: 'Viewport ref', description: '`viewportRef` reaches the scrolling node for scroll position and restoration.', render: ViewportRef },
    {
      name: 'Native scroller helper',
      description: 'The `no-scrollbar` utility hides the OS bar on a plain overflow container, such as a chip row.',
      render: NativeScrollerHelper,
    },
  ],
});
