import { useState } from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger, Button } from '@publikit/ui';
import { defineDemo } from '../../kit';

const FAQ = [
  {
    value: 'schedule',
    question: 'Can I schedule a story for later?',
    answer: 'Yes. Pick a publish date in the story settings and it goes live at that time in the office time zone.',
  },
  {
    value: 'roles',
    question: 'Who can approve a story?',
    answer: 'Editors and office admins. Reporters can submit a story for approval but cannot publish it themselves.',
  },
  {
    value: 'archive',
    question: 'How long are feed items kept?',
    answer: 'Indefinitely. Collected feed items and their media stay in the archive until an admin removes them.',
  },
] as const;

function Items() {
  return (
    <>
      {FAQ.map((item) => (
        <AccordionItem key={item.value} value={item.value}>
          <AccordionTrigger>{item.question}</AccordionTrigger>
          <AccordionContent>{item.answer}</AccordionContent>
        </AccordionItem>
      ))}
    </>
  );
}

function Single() {
  return (
    <Accordion defaultValue={['schedule']} className="max-w-xl">
      <Items />
    </Accordion>
  );
}

function Multiple() {
  return (
    <Accordion multiple defaultValue={['schedule', 'roles']} className="max-w-xl">
      <Items />
    </Accordion>
  );
}

function AlwaysOneOpen() {
  return (
    <Accordion collapsible={false} defaultValue={['roles']} className="max-w-xl">
      <Items />
    </Accordion>
  );
}

function Disabled() {
  return (
    <div className="grid max-w-xl gap-8">
      <Accordion defaultValue={['schedule']}>
        <AccordionItem value="schedule">
          <AccordionTrigger>Enabled item</AccordionTrigger>
          <AccordionContent>This item opens and closes.</AccordionContent>
        </AccordionItem>
        <AccordionItem value="locked" disabled>
          <AccordionTrigger>Disabled item</AccordionTrigger>
          <AccordionContent>Not reachable.</AccordionContent>
        </AccordionItem>
        <AccordionItem value="trigger">
          <AccordionTrigger disabled>Disabled trigger only</AccordionTrigger>
          <AccordionContent>Not reachable.</AccordionContent>
        </AccordionItem>
      </Accordion>
      <Accordion disabled defaultValue={['schedule']}>
        <Items />
      </Accordion>
    </div>
  );
}

function Controlled() {
  const [value, setValue] = useState<string[]>(['roles']);
  const all = FAQ.map((item) => item.value);
  return (
    <div className="max-w-xl space-y-3">
      <div className="flex items-center gap-2">
        <Button size="sm" variant="outline" onClick={() => setValue(all)}>
          Expand all
        </Button>
        <Button size="sm" variant="outline" onClick={() => setValue([])}>
          Collapse all
        </Button>
        <span className="text-xs text-muted-foreground">Open: {value.length ? value.join(', ') : 'none'}</span>
      </div>
      <Accordion multiple value={value} onValueChange={setValue}>
        <Items />
      </Accordion>
    </div>
  );
}

function LongContent() {
  return (
    <Accordion defaultValue={['terms']} className="max-w-sm">
      <AccordionItem value="terms">
        <AccordionTrigger>
          A long heading that wraps onto a second line when the accordion sits in a narrow column
        </AccordionTrigger>
        <AccordionContent>
          <p>
            Stories move through draft, review and published. Each move is recorded in the activity panel with the
            person who made it.
          </p>
          <p>
            Read the <a href="#workflow">workflow guide</a> for the full list of stages and who may move a story between
            them.
          </p>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="short">
        <AccordionTrigger>Short</AccordionTrigger>
        <AccordionContent>One line.</AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Accordion',
  description: 'Sections that open from their headings. One open at a time by default.',
  covers: ['Accordion', 'AccordionItem', 'AccordionTrigger', 'AccordionContent'],
  stories: [
    { name: 'Single', description: 'Opening one item closes the other.', render: Single },
    { name: 'Multiple', render: Multiple },
    {
      name: 'Always one open',
      description: '`collapsible={false}`: the open item cannot be closed.',
      render: AlwaysOneOpen,
    },
    {
      name: 'Disabled',
      description: 'A disabled item, a disabled trigger, then a whole accordion disabled.',
      render: Disabled,
    },
    { name: 'Controlled', render: Controlled },
    { name: 'Long content', description: 'Wrapping heading, paragraphs and a link in the panel.', render: LongContent },
  ],
});
