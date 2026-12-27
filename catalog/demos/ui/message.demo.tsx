import {
  Avatar,
  AvatarFallback,
  Bubble,
  BubbleContent,
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageGroup,
  MessageHeader,
} from '@publikit/ui';
import { defineDemo } from '../../kit';

function Initials({ children }: { children: string }) {
  return (
    <Avatar className="size-8">
      <AvatarFallback className="text-xs">{children}</AvatarFallback>
    </Avatar>
  );
}

function Alignment() {
  return (
    <MessageGroup className="max-w-lg">
      <Message>
        <MessageAvatar>
          <Initials>MO</Initials>
        </MessageAvatar>
        <MessageContent>
          <Bubble variant="muted">
            <BubbleContent>Can you take the council story?</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Message align="end">
        <MessageAvatar>
          <Initials>HG</Initials>
        </MessageAvatar>
        <MessageContent>
          <Bubble>
            <BubbleContent>On it. Draft by four.</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
    </MessageGroup>
  );
}

function HeaderAndFooter() {
  return (
    <MessageGroup className="max-w-lg">
      <Message>
        <MessageAvatar>
          <Initials>MO</Initials>
        </MessageAvatar>
        <MessageContent>
          <MessageHeader>Mira Okafor</MessageHeader>
          <Bubble variant="muted">
            <BubbleContent>The photo desk needs the caption list before noon.</BubbleContent>
          </Bubble>
          <MessageFooter>09:42</MessageFooter>
        </MessageContent>
      </Message>
      <Message align="end">
        <MessageAvatar>
          <Initials>HG</Initials>
        </MessageAvatar>
        <MessageContent>
          <MessageHeader>You</MessageHeader>
          <Bubble>
            <BubbleContent>Sending it now.</BubbleContent>
          </Bubble>
          <MessageFooter>09:44 · Read</MessageFooter>
        </MessageContent>
      </Message>
    </MessageGroup>
  );
}

function WithoutAvatar() {
  return (
    <MessageGroup className="max-w-lg">
      <Message>
        <MessageContent>
          <Bubble variant="muted">
            <BubbleContent>No avatar on this side.</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Message align="end">
        <MessageContent>
          <Bubble>
            <BubbleContent>Nor on this one.</BubbleContent>
          </Bubble>
          <MessageFooter>Delivered</MessageFooter>
        </MessageContent>
      </Message>
    </MessageGroup>
  );
}

function ConsecutiveAndLong() {
  return (
    <MessageGroup className="max-w-md">
      <Message>
        <MessageAvatar>
          <Initials>TL</Initials>
        </MessageAvatar>
        <MessageContent>
          <MessageHeader>Teodor Lindqvist</MessageHeader>
          <Bubble variant="muted">
            <BubbleContent>Two things.</BubbleContent>
          </Bubble>
          <Bubble variant="muted">
            <BubbleContent>
              First, the transport levy numbers changed overnight, so the second paragraph needs rewriting before we
              publish. Second, legal wants to see the quote from the district chair.
            </BubbleContent>
          </Bubble>
          <Bubble variant="muted">
            <BubbleContent>
              https://example.com/newsroom/2026/12/03/budget-vote-delayed-until-thursday-after-overnight-talks-stall
            </BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
    </MessageGroup>
  );
}

function GhostContent() {
  return (
    <MessageGroup className="max-w-lg">
      <Message>
        <MessageAvatar>
          <Initials>AI</Initials>
        </MessageAvatar>
        <MessageContent>
          <MessageHeader>Assistant</MessageHeader>
          <Bubble variant="ghost">
            <BubbleContent>
              With a ghost bubble the header and footer drop their inline padding so they line up with the text.
            </BubbleContent>
          </Bubble>
          <MessageFooter>Generated just now</MessageFooter>
        </MessageContent>
      </Message>
    </MessageGroup>
  );
}

const THREAD = [
  { id: 1, mine: false, name: 'Mira Okafor', initials: 'MO', text: 'Morning. Is the budget piece still on for today?', time: '08:58' },
  { id: 2, mine: true, name: 'You', initials: 'HG', text: 'Yes, the vote moved to Thursday but we run the explainer today.', time: '09:01' },
  { id: 3, mine: false, name: 'Mira Okafor', initials: 'MO', text: 'Good. I have three photos from the chamber.', time: '09:02' },
  { id: 4, mine: true, name: 'You', initials: 'HG', text: 'Send the wide one.', time: '09:03' },
] as const;

function Conversation() {
  return (
    <MessageGroup className="max-w-lg rounded-lg border p-4">
      {THREAD.map((entry) => (
        <Message key={entry.id} align={entry.mine ? 'end' : 'start'} highlighted={entry.id === 3}>
          <MessageAvatar>
            <Initials>{entry.initials}</Initials>
          </MessageAvatar>
          <MessageContent>
            <MessageHeader>{entry.name}</MessageHeader>
            <Bubble variant={entry.mine ? 'default' : 'muted'} tail>
              <BubbleContent>{entry.text}</BubbleContent>
            </Bubble>
            <MessageFooter>{entry.time}</MessageFooter>
          </MessageContent>
        </Message>
      ))}
    </MessageGroup>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Message',
  description: 'The layout of one chat message: avatar, header, content and footer. The content is usually a `Bubble`.',
  covers: ['MessageGroup', 'Message', 'MessageAvatar', 'MessageContent', 'MessageFooter', 'MessageHeader'],
  stories: [
    { name: 'Alignment', description: '`align="start"` (default) and `align="end"`.', render: Alignment },
    { name: 'Header and footer', render: HeaderAndFooter },
    { name: 'Without avatar', render: WithoutAvatar },
    { name: 'Consecutive and long content', render: ConsecutiveAndLong },
    { name: 'Ghost bubble', render: GhostContent },
    {
      name: 'Conversation',
      description: 'Bubbles take their side from the message. The third row is `highlighted`, as after a jump to it.',
      render: Conversation,
    },
  ],
});
