import { Pencil, Pin, Reply, SmilePlus } from 'lucide-react';
import { Bubble, BubbleActions, BubbleContent, BubbleGroup, BubbleMeta, BubbleQuote, Button } from '@publikit/ui';
import { defineDemo, placeholderImage } from '../../kit';

const VARIANTS = ['default', 'secondary', 'muted', 'tinted', 'outline', 'ghost', 'destructive'] as const;

function Variants() {
  return (
    <BubbleGroup className="max-w-md">
      {VARIANTS.map((variant) => (
        <Bubble key={variant} variant={variant}>
          <BubbleContent>{variant}: the layout is ready for review.</BubbleContent>
        </Bubble>
      ))}
    </BubbleGroup>
  );
}

function Alignment() {
  return (
    <BubbleGroup className="max-w-md">
      <Bubble variant="muted" align="start">
        <BubbleContent>Is the front page locked?</BubbleContent>
      </Bubble>
      <Bubble align="end">
        <BubbleContent>Not yet, sports is still waiting on a photo.</BubbleContent>
      </Bubble>
      <Bubble align="end">
        <BubbleContent>Ten more minutes.</BubbleContent>
      </Bubble>
    </BubbleGroup>
  );
}

function TailAndRuns() {
  return (
    <BubbleGroup className="max-w-md gap-0.5">
      <Bubble variant="muted">
        <BubbleContent>A run of bubbles from one sender.</BubbleContent>
      </Bubble>
      <Bubble variant="muted" tail>
        <BubbleContent>Only the last one has a tail.</BubbleContent>
      </Bubble>
      <Bubble align="end" className="mt-2">
        <BubbleContent>The tail points at the sender,</BubbleContent>
      </Bubble>
      <Bubble align="end" tail>
        <BubbleContent>so it flips with the side and with the direction.</BubbleContent>
      </Bubble>
    </BubbleGroup>
  );
}

function MetaAndQuote() {
  return (
    <BubbleGroup className="max-w-md">
      {(['muted', 'default', 'destructive'] as const).map((variant) => (
        <Bubble key={variant} variant={variant} align={variant === 'default' ? 'end' : 'start'}>
          <BubbleContent>
            <BubbleMeta className="mb-1">
              <Pin aria-hidden="true" />
              Pinned by Mira Okafor
            </BubbleMeta>
            <BubbleQuote>
              <span className="font-medium">Teodor Lindqvist</span>
              <p>Is the front page locked?</p>
            </BubbleQuote>
            Not yet, sports is still waiting on a photo.
            <BubbleMeta className="mt-1">edited</BubbleMeta>
          </BubbleContent>
        </Bubble>
      ))}
    </BubbleGroup>
  );
}

function Actions() {
  return (
    <BubbleGroup className="max-w-md gap-10 pt-10">
      <Bubble variant="muted">
        <BubbleContent>Hover, focus or tab into the bubble.</BubbleContent>
        <BubbleActions aria-label="Message actions">
          <Button variant="ghost" size="icon-xs" aria-label="Reply">
            <Reply />
          </Button>
          <Button variant="ghost" size="icon-xs" aria-label="Add reaction">
            <SmilePlus />
          </Button>
        </BubbleActions>
      </Bubble>
      <Bubble align="end">
        <BubbleContent>On the end side they hang from the end edge.</BubbleContent>
        <BubbleActions aria-label="Message actions">
          <Button variant="ghost" size="icon-xs" aria-label="Reply">
            <Reply />
          </Button>
          <Button variant="ghost" size="icon-xs" aria-label="Edit">
            <Pencil />
          </Button>
        </BubbleActions>
      </Bubble>
    </BubbleGroup>
  );
}

function Interactive() {
  return (
    <BubbleGroup className="max-w-md">
      {VARIANTS.map((variant) => (
        <Bubble key={variant} variant={variant}>
          <BubbleContent render={<button type="button" />}>Button bubble ({variant})</BubbleContent>
        </Bubble>
      ))}
      <Bubble variant="outline" align="end">
        <BubbleContent render={<a href="#thread" />}>Link bubble: open the thread</BubbleContent>
      </Bubble>
    </BubbleGroup>
  );
}

function LongContent() {
  return (
    <BubbleGroup className="max-w-sm">
      <Bubble variant="muted">
        <BubbleContent>
          The council vote moved to Thursday, so the explainer needs a new intro and the timeline graphic has to lose
          the last step. I can take the intro if someone else updates the graphic before noon.
        </BubbleContent>
      </Bubble>
      <Bubble align="end">
        <BubbleContent>
          https://example.com/newsroom/stories/2026/11/council-budget-vote-explainer-revised-timeline-draft-3
        </BubbleContent>
      </Bubble>
      <Bubble variant="outline">
        <BubbleContent className="p-1">
          <img src={placeholderImage(320, 200, 'timeline.png')} alt="Timeline graphic" className="rounded-lg" />
        </BubbleContent>
      </Bubble>
      <Bubble variant="ghost">
        <BubbleContent>
          The ghost variant has no padding or background and may use the full width, for system text or rich content
          that brings its own frame.
        </BubbleContent>
      </Bubble>
    </BubbleGroup>
  );
}

function Conversation() {
  return (
    <div className="max-w-md space-y-4 rounded-lg bg-card p-6">
      <BubbleGroup>
        <Bubble variant="muted">
          <BubbleContent>Morning. Who has the weather page today?</BubbleContent>
        </Bubble>
        <Bubble variant="muted">
          <BubbleContent>It needs the storm warning box.</BubbleContent>
        </Bubble>
      </BubbleGroup>
      <BubbleGroup>
        <Bubble align="end">
          <BubbleContent>Me. The box is in, waiting for the map.</BubbleContent>
        </Bubble>
      </BubbleGroup>
      <BubbleGroup>
        <Bubble variant="destructive">
          <BubbleContent>Message not delivered. Tap to retry.</BubbleContent>
        </Bubble>
      </BubbleGroup>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Bubble',
  description: 'A chat bubble: content, alignment, tail, meta lines, a quoted reply and hover actions.',
  covers: ['BubbleGroup', 'Bubble', 'BubbleContent', 'BubbleMeta', 'BubbleQuote', 'BubbleActions'],
  stories: [
    { name: 'Variants', render: Variants },
    { name: 'Alignment', render: Alignment },
    { name: 'Tail and runs', description: '`tail` squares the corner next to the sender.', render: TailAndRuns },
    {
      name: 'Meta and quote',
      description: 'Both read the bubble\'s own tones, so they need no variant of their own.',
      render: MetaAndQuote,
    },
    {
      name: 'Actions',
      description: 'Shown on hover, on focus within the bubble, and while one of them has a popup open.',
      render: Actions,
    },
    {
      name: 'Interactive content',
      description: 'Content rendered as a button or a link gets hover and focus styles per variant.',
      render: Interactive,
    },
    { name: 'Long content', description: 'Wrapping text, an unbreakable URL, an image and the ghost variant.', render: LongContent },
    { name: 'Conversation', render: Conversation },
  ],
});
