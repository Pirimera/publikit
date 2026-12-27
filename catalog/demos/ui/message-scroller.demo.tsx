import { useState } from 'react';
import {
  Bubble,
  BubbleContent,
  Button,
  Message,
  MessageContent,
  MessageScroller,
  MessageScrollerButton,
  createScrollAreaController,
} from '@publikit/ui';
import { defineDemo } from '../../kit';

const OPENING = [
  'Morning. Is the budget piece still on for today?',
  'Yes, the vote moved to Thursday but we run the explainer today.',
  'Good. I have three photos from the chamber.',
  'Send the wide one.',
  'Sent. Caption list is in the folder.',
  'Legal wants to see the quote from the district chair.',
  'Forwarding it now.',
  'The levy numbers changed overnight, second paragraph needs a rewrite.',
  'On it.',
  'Ten more minutes.',
];

function Thread({ lines }: { lines: readonly string[] }) {
  return (
    <div role="log" aria-label="Newsroom chat" className="flex flex-col gap-1 p-3">
      {lines.map((line, index) => (
        // The list only grows at its end, so the index is a stable key.
        <Message key={index} align={index % 2 === 1 ? 'end' : 'start'}>
          <MessageContent>
            <Bubble variant={index % 2 === 1 ? 'default' : 'muted'} tail>
              <BubbleContent>{line}</BubbleContent>
            </Bubble>
          </MessageContent>
        </Message>
      ))}
    </div>
  );
}

function FollowsTheEnd() {
  const [lines, setLines] = useState<readonly string[]>(OPENING);
  return (
    <div className="max-w-md space-y-3">
      <MessageScroller className="h-72 rounded-lg border">
        <Thread lines={lines} />
      </MessageScroller>
      <Button variant="outline" size="sm" onClick={() => setLines((current) => [...current, `New message ${current.length + 1}`])}>
        Receive a message
      </Button>
    </div>
  );
}

function Controller() {
  const [controller] = useState(createScrollAreaController);
  const [lines, setLines] = useState<readonly string[]>(OPENING);
  return (
    <div className="max-w-md space-y-3">
      <MessageScroller controller={controller} className="h-72 rounded-lg border">
        <Thread lines={lines} />
      </MessageScroller>
      <Button
        size="sm"
        onClick={() => {
          setLines((current) => [...current, `My message ${current.length + 1}`]);
          controller.scrollToEnd({ behavior: 'instant' });
        }}
      >
        Send a message
      </Button>
    </div>
  );
}

function CustomButton() {
  return (
    <MessageScroller
      className="h-72 max-w-md rounded-lg border"
      scrollToEnd={
        <MessageScrollerButton variant="default" size="sm" className="gap-1.5">
          Latest
        </MessageScrollerButton>
      }
    >
      <Thread lines={OPENING} />
    </MessageScroller>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'MessageScroller',
  description:
    'The scrolling body of a chat. It opens at the newest message and follows the end while content grows; scrolling up lets go.',
  covers: ['MessageScroller', 'MessageScrollerButton', 'createScrollAreaController'],
  stories: [
    {
      name: 'Follows the end',
      description: 'Scroll up and add a message: the view stays, and the button brings you back.',
      render: FollowsTheEnd,
    },
    {
      name: 'Controller',
      description: 'Sending your own message jumps to the end from outside, wherever the view was.',
      render: Controller,
    },
    { name: 'Custom button', description: 'Pass your own `MessageScrollerButton`, or `false` for none.', render: CustomButton },
  ],
});
