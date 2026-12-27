import { useState } from 'react';
import {
  Button,
  Carousel,
  CarouselContent,
  CarouselCounter,
  CarouselDots,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@publikit/ui';
import { defineDemo, placeholderImage } from '../../kit';

const SLIDES = [1, 2, 3, 4, 5] as const;

function Slide({ index, className }: { index: number; className?: string }) {
  return (
    <img
      src={placeholderImage(640, 360, `Slide ${index}`, 200 + index * 30)}
      alt={`Slide ${index}`}
      className={className ?? 'aspect-video w-full rounded-lg object-cover'}
    />
  );
}

function Basic() {
  return (
    <div>
      <Carousel aria-label="Gallery" className="max-w-md">
        <CarouselContent>
          {SLIDES.map((index) => (
            <CarouselItem key={index}>
              <Slide index={index} />
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>
    </div>
  );
}

function WithDots() {
  return (
    <Carousel aria-label="Featured stories" className="max-w-md">
      <CarouselContent>
        {SLIDES.map((index) => (
          <CarouselItem key={index}>
            <Slide index={index} />
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselDots
        count={SLIDES.length}
        aria-label="Choose a slide"
        className="absolute inset-x-0 bottom-3 justify-center"
        dotClassName="bg-white/60 hover:bg-white/80"
      />
    </Carousel>
  );
}

function PageCount() {
  return (
    <Carousel aria-label="Photo essay" className="max-w-md">
      <CarouselContent>
        {SLIDES.map((index) => (
          <CarouselItem key={index}>
            <Slide index={index} />
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselCounter className="absolute bottom-3 left-1/2 z-10 -translate-x-1/2" />
    </Carousel>
  );
}

function DotsBelow() {
  return (
    <Carousel aria-label="Photo essay" className="max-w-md space-y-3">
      <CarouselContent>
        {SLIDES.map((index) => (
          <CarouselItem key={index}>
            <Slide index={index} />
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselDots count={SLIDES.length} aria-label="Choose a slide" className="justify-center" />
    </Carousel>
  );
}

function SeveralPerPage() {
  return (
    <div>
      <Carousel aria-label="Related stories" slidesPerPage="auto" align="start" className="max-w-xl">
        <CarouselContent className="gap-3">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((index) => (
            <CarouselItem key={index} className="basis-[calc((100%-1.5rem)/3)]">
              <Slide index={index} className="aspect-square w-full rounded-lg object-cover" />
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>
    </div>
  );
}

function Loop() {
  return (
    <div>
      <Carousel aria-label="Looping gallery" loop className="max-w-md">
        <CarouselContent>
          {SLIDES.map((index) => (
            <CarouselItem key={index}>
              <Slide index={index} />
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious variant="secondary" size="icon" />
        <CarouselNext variant="secondary" size="icon" />
      </Carousel>
    </div>
  );
}

function Vertical() {
  return (
    <div className="py-12">
      <Carousel aria-label="Headlines" orientation="vertical" className="max-w-xs">
        <CarouselContent className="h-44" viewportClassName="rounded-lg border">
          {SLIDES.map((index) => (
            <CarouselItem key={index} className="flex items-center justify-center p-6 text-sm">
              Headline {index} of {SLIDES.length}
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>
    </div>
  );
}

function Controlled() {
  const [page, setPage] = useState(2);
  return (
    <div className="max-w-md space-y-3">
      <div className="flex items-center gap-2">
        {SLIDES.map((index) => (
          <Button
            key={index}
            size="sm"
            variant={page === index ? 'default' : 'outline'}
            aria-pressed={page === index}
            onClick={() => setPage(index)}
          >
            {index}
          </Button>
        ))}
        <span className="text-xs text-muted-foreground">Page {page}</span>
      </div>
      <Carousel aria-label="Controlled gallery" page={page} onPageChange={setPage}>
        <CarouselContent>
          {SLIDES.map((index) => (
            <CarouselItem key={index}>
              <Slide index={index} />
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>
    </div>
  );
}

function PointerStep() {
  return (
    <div className="grid gap-8">
      <Carousel aria-label="Pointer steps slides" hoverStep className="max-w-md">
        <CarouselContent>
          {SLIDES.map((index) => (
            <CarouselItem key={index}>
              <Slide index={index} />
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>
      <Carousel aria-label="Pointer steps vertical slides" hoverStep orientation="vertical" className="max-w-xs">
        <CarouselContent className="h-44" viewportClassName="rounded-lg border">
          {SLIDES.map((index) => (
            <CarouselItem key={index} className="flex items-center justify-center p-6 text-sm">
              Headline {index} of {SLIDES.length}
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>
    </div>
  );
}

function Edges() {
  return (
    <div className="grid gap-8">
      <Carousel aria-label="One slide" className="max-w-md">
        <CarouselContent>
          <CarouselItem>
            <Slide index={1} />
          </CarouselItem>
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
        <CarouselDots
          count={1}
          aria-label="Choose a slide"
          className="absolute inset-x-0 bottom-3 justify-center"
          dotClassName="bg-white/60 hover:bg-white/80"
        />
      </Carousel>
      <Carousel aria-label="No dragging" drag={false} className="max-w-md">
        <CarouselContent>
          {SLIDES.map((index) => (
            <CarouselItem key={index} aria-label={`Photo ${index}, city council`}>
              <Slide index={index} />
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious aria-label="Previous photo" />
        <CarouselNext aria-label="Next photo" />
      </Carousel>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Carousel',
  description: 'Slides that scroll and snap, with step buttons and page dots.',
  covers: ['Carousel', 'CarouselContent', 'CarouselItem', 'CarouselPrevious', 'CarouselNext', 'CarouselDots', 'CarouselCounter'],
  stories: [
    {
      name: 'Basic',
      description: 'Previous and Next sit over the slides, inside the box at either end.',
      render: Basic,
    },
    { name: 'With dots', description: 'Dots over the slides take a media colour through `dotClassName`; below the slides they use the default.', render: WithDots },
    {
      name: 'Page count',
      description: '`CarouselCounter` shows the page, and hides when there is only one.',
      render: PageCount,
    },
    { name: 'Dots below', description: 'The same dots on the page background.', render: DotsBelow },
    { name: 'Several per page', description: 'Three slides per page, spaced with `gap-*` and a basis that leaves room for it; Next moves a page.', render: SeveralPerPage },
    { name: 'Loop', description: 'Step buttons with another variant and size.', render: Loop },
    { name: 'Vertical', render: Vertical },
    {
      name: 'Pointer step',
      description: '`hoverStep` pages when the pointer travels along the slides. Toward the next page advances; a vertical carousel uses that axis. Buttons and dots still work.',
      render: PointerStep,
    },
    { name: 'Controlled', description: 'The page is driven from outside; swiping reports back.', render: Controlled },
    {
      name: 'Edges',
      description: 'A single slide (nothing to step to), then `drag={false}` with custom accessible names.',
      render: Edges,
    },
  ],
});
