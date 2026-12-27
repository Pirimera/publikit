import { useState } from 'react';
import { Avatar, AvatarFallback, HoverCard, HoverCardArrow, HoverCardContent, HoverCardTrigger } from '@publikit/ui';
import { defineDemo } from '../../kit';

const SIDES = ['top', 'right', 'bottom', 'left'] as const;
const ALIGNS = ['start', 'center', 'end'] as const;

function ProfilePreview() {
  return (
    <div className="flex gap-3">
      <Avatar>
        <AvatarFallback>HG</AvatarFallback>
      </Avatar>
      <div className="space-y-1">
        <p className="font-medium">Hollis Grant</p>
        <p className="text-muted-foreground">Design engineer on the payments team. Writes about forms and motion.</p>
        <p className="text-xs text-muted-foreground">Joined March 2021</p>
      </div>
    </div>
  );
}

function Basic() {
  return (
    <p className="text-sm">
      Reviewed by{' '}
      <HoverCard>
        <HoverCardTrigger href="#people/hollis" className="font-medium underline underline-offset-4">
          @hollis
        </HoverCardTrigger>
        <HoverCardContent>
          <HoverCardArrow />
          <ProfilePreview />
        </HoverCardContent>
      </HoverCard>{' '}
      yesterday.
    </p>
  );
}

function Placement() {
  return (
    <div className="space-y-4 text-sm">
      <div className="flex flex-wrap gap-6">
        {SIDES.map((side) => (
          <HoverCard key={side}>
            <HoverCardTrigger href={`#side-${side}`} className="underline underline-offset-4">
              side: {side}
            </HoverCardTrigger>
            <HoverCardContent side={side}>Opens on the {side} of the link.</HoverCardContent>
          </HoverCard>
        ))}
      </div>
      <div className="flex flex-wrap gap-6">
        {ALIGNS.map((align) => (
          <HoverCard key={align}>
            <HoverCardTrigger href={`#align-${align}`} className="underline underline-offset-4">
              align: {align}
            </HoverCardTrigger>
            <HoverCardContent align={align}>Lines up with the {align} of the link.</HoverCardContent>
          </HoverCard>
        ))}
      </div>
    </div>
  );
}

function Delays() {
  return (
    <div className="flex flex-wrap gap-6 text-sm">
      <HoverCard delay={0} closeDelay={0}>
        <HoverCardTrigger href="#instant" className="underline underline-offset-4">
          Instant
        </HoverCardTrigger>
        <HoverCardContent>No open or close delay.</HoverCardContent>
      </HoverCard>
      <HoverCard delay={800} closeDelay={600}>
        <HoverCardTrigger href="#slow" className="underline underline-offset-4">
          Slow
        </HoverCardTrigger>
        <HoverCardContent>Opens after 800 ms, closes after 600 ms.</HoverCardContent>
      </HoverCard>
      <HoverCard disabled>
        <HoverCardTrigger href="#disabled" className="underline underline-offset-4">
          Disabled
        </HoverCardTrigger>
        <HoverCardContent>Never shown; the link still works.</HoverCardContent>
      </HoverCard>
    </div>
  );
}

function LongContent() {
  return (
    <HoverCard>
      <HoverCardTrigger href="#article" className="text-sm underline underline-offset-4">
        Budget vote delayed
      </HoverCardTrigger>
      <HoverCardContent className="w-80">
        <p className="font-medium">Budget vote delayed until Thursday after overnight talks stall</p>
        <p className="mt-1 text-muted-foreground">
          Council leaders failed to agree on the transport levy, pushing the final vote back by two days. A revised
          proposal is expected on Wednesday evening, with amendments from three districts still outstanding.
        </p>
      </HoverCardContent>
    </HoverCard>
  );
}

function Controlled() {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex items-center gap-4 text-sm">
      <HoverCard open={open} onOpenChange={(next) => setOpen(next)}>
        <HoverCardTrigger href="#people/mira" className="underline underline-offset-4">
          @mira
        </HoverCardTrigger>
        <HoverCardContent side="right">Mira Okafor, photo editor.</HoverCardContent>
      </HoverCard>
      <span className="text-muted-foreground">open: {String(open)}</span>
    </div>
  );
}

function OpenByDefault() {
  return (
    <div className="p-6 text-sm">
      <HoverCard defaultOpen>
        <HoverCardTrigger href="#people/hollis" className="font-medium underline underline-offset-4">
          @hollis
        </HoverCardTrigger>
        <HoverCardContent align="start">
          <ProfilePreview />
        </HoverCardContent>
      </HoverCard>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Hover Card',
  description: 'A preview of where a link goes, shown to someone who pauses on it. The trigger is a link and still navigates.',
  covers: ['HoverCard', 'HoverCardTrigger', 'HoverCardContent', 'HoverCardArrow'],
  stories: [
    { name: 'Basic', description: 'Hover the link, or Tab to it and wait. `HoverCardArrow` points at it.', render: Basic },
    { name: 'Placement', description: 'Each `side`, then each `align`.', render: Placement },
    { name: 'Delays and disabled', render: Delays },
    { name: 'Long content', render: LongContent },
    { name: 'Controlled', render: Controlled },
    {
      name: 'Open by default',
      description: '`defaultOpen`, so the card is visible without hovering.',
      onDemand: true,
      render: OpenByDefault,
    },
  ],
});
