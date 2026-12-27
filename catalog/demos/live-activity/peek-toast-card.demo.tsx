import { useState } from 'react';
import { BellRing, MessageSquare, Wifi } from 'lucide-react';
import { PeekToastCard, type LiveActivityPeek, type LiveActivityTone } from '@publikit/live-activity';
import { defineDemo, placeholderImage } from '../../kit';

const TONES: readonly LiveActivityTone[] = ['primary', 'success', 'live', 'warning'];
const noop = () => undefined;

function Status() {
  return (
    <div className="space-y-3">
      <PeekToastCard peek={{ id: 'online', tone: 'success', icon: Wifi, title: 'Back online' }} onDismiss={noop} />
      <PeekToastCard
        peek={{
          id: 'reminder',
          tone: 'warning',
          icon: BellRing,
          title: 'Design review starts in 5 minutes',
          body: 'Meeting room 2, or join from the calendar.',
        }}
        onDismiss={noop}
      />
    </div>
  );
}

function Clickable() {
  const [log, setLog] = useState<string[]>([]);
  const peek: LiveActivityPeek = {
    id: 'message',
    tone: 'primary',
    icon: MessageSquare,
    title: 'Dana Whitfield',
    body: 'Can you look at the budget sheet before the review this afternoon?',
    avatarUrl: placeholderImage(80, 80, 'DW', 20),
    onOpen: () => setLog((items) => [...items, 'opened']),
  };
  return (
    <div className="space-y-3">
      <PeekToastCard peek={peek} onDismiss={() => setLog((items) => [...items, 'dismissed'])} />
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {log.length === 0 ? 'With `onOpen` the card is a button. Press it.' : log.join(', ')}
      </p>
    </div>
  );
}

function LongContent() {
  return (
    <PeekToastCard
      peek={{
        id: 'long',
        tone: 'primary',
        icon: MessageSquare,
        title: 'Regional editors and correspondents — weekly coordination channel',
        body: 'The agenda for Thursday has moved: the budget review now comes first, then the hiring plan, and the print schedule is pushed to next week so that everyone has time to read the proposal.',
        onOpen: noop,
      }}
      onDismiss={noop}
    />
  );
}

function Tones() {
  return (
    <div className="space-y-3">
      {TONES.map((tone) => (
        <PeekToastCard key={tone} peek={{ id: tone, tone, icon: BellRing, title: `Tone: ${tone}` }} onDismiss={noop} />
      ))}
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/live-activity',
  title: 'Peek Toast Card',
  description: 'The card a peek is shown in when no presenter (a dynamic bar) is mounted and it falls back to a toast.',
  covers: ['PeekToastCard'],
  stories: [
    { name: 'Status', description: 'Without `onOpen` the card is a status message; with and without a body.', render: Status },
    { name: 'Clickable, with avatar', render: Clickable },
    { name: 'Long content', description: 'The title is cut to one line, the body to two.', render: LongContent },
    { name: 'Tones', description: 'One card per `tone` of the peek.', render: Tones },
  ],
});
