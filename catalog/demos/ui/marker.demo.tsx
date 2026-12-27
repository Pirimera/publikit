import { CalendarDays, GitBranch, Lock, UserPlus } from 'lucide-react';
import { Marker, MarkerContent, MarkerIcon, markerVariants } from '@publikit/ui';
import { defineDemo } from '../../kit';

const VARIANTS = ['default', 'separator', 'border'] as const;

function Variants() {
  return (
    <div className="grid max-w-md gap-6">
      {VARIANTS.map((variant) => (
        <div key={variant} className="grid gap-2">
          <span className="text-xs text-muted-foreground">{variant}</span>
          <Marker variant={variant}>
            <MarkerContent>Mira joined the conversation</MarkerContent>
          </Marker>
        </div>
      ))}
    </div>
  );
}

function WithIcon() {
  return (
    <div className="grid max-w-md gap-4">
      <Marker>
        <MarkerIcon>
          <UserPlus />
        </MarkerIcon>
        <MarkerContent>Hollis added Mira Okafor</MarkerContent>
      </Marker>
      <Marker variant="separator">
        <MarkerIcon>
          <CalendarDays />
        </MarkerIcon>
        <MarkerContent>Thursday, 3 December</MarkerContent>
      </Marker>
      <Marker variant="border">
        <MarkerIcon>
          <Lock />
        </MarkerIcon>
        <MarkerContent>Messages are end-to-end encrypted</MarkerContent>
      </Marker>
    </div>
  );
}

function WithLink() {
  return (
    <div className="grid max-w-md gap-4">
      <Marker>
        <MarkerIcon>
          <GitBranch />
        </MarkerIcon>
        <MarkerContent>
          Moved to <a href="#review">Review</a> by Hollis
        </MarkerContent>
      </Marker>
      <Marker render={<a href="#history" />}>
        <MarkerContent>The whole marker as a link (`render`)</MarkerContent>
      </Marker>
    </div>
  );
}

function LongContent() {
  return (
    <div className="grid max-w-xs gap-4">
      <Marker>
        <MarkerIcon>
          <UserPlus />
        </MarkerIcon>
        <MarkerContent>
          Hollis Grant added Mira Okafor, Teodor Lindqvist and four others to Budget-coverage-planning-and-follow-ups
        </MarkerContent>
      </Marker>
      <Marker variant="separator">
        <MarkerContent>Thursday, 3 December 2026, late edition</MarkerContent>
      </Marker>
    </div>
  );
}

function VariantsHelper() {
  return (
    <p className={markerVariants({ variant: 'border' })}>
      A paragraph styled with `markerVariants({'{'} variant: 'border' {'}'})`.
    </p>
  );
}

function InThread() {
  return (
    <div className="grid max-w-md gap-3">
      <Marker variant="separator">
        <MarkerContent>Yesterday</MarkerContent>
      </Marker>
      <p className="rounded-xl bg-muted px-3 py-2 text-sm">Can you take the council story?</p>
      <Marker>
        <MarkerIcon>
          <UserPlus />
        </MarkerIcon>
        <MarkerContent>Mira joined</MarkerContent>
      </Marker>
      <p className="rounded-xl bg-muted px-3 py-2 text-sm">On it. Draft by four.</p>
      <Marker variant="separator">
        <MarkerContent>Today</MarkerContent>
      </Marker>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Marker',
  description: 'A quiet line in a thread or list: a system event, a date divider, a note.',
  covers: ['Marker', 'MarkerIcon', 'MarkerContent', 'markerVariants'],
  stories: [
    { name: 'Variants', render: Variants },
    { name: 'With icon', render: WithIcon },
    { name: 'With link', description: 'A link inside the content, and the marker rendered as a link.', render: WithLink },
    { name: 'Long content', render: LongContent },
    { name: 'markerVariants', description: 'The class helper on another element.', render: VariantsHelper },
    { name: 'In a thread', render: InThread },
  ],
});
