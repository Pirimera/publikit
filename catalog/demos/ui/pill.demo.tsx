import { Check, Clock, TriangleAlert } from 'lucide-react';
import { Pill, pillVariants } from '@publikit/ui';
import { defineDemo } from '../../kit';

const VARIANTS = ['default', 'secondary', 'destructive', 'outline'] as const;

function Variants() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {VARIANTS.map((variant) => (
        <Pill key={variant} variant={variant}>
          {variant}
        </Pill>
      ))}
    </div>
  );
}

function WithIcon() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Pill variant="secondary" className="gap-1">
        <Check className="size-3" aria-hidden="true" />
        Published
      </Pill>
      <Pill variant="outline" className="gap-1">
        <Clock className="size-3" aria-hidden="true" />
        Scheduled
      </Pill>
      <Pill variant="destructive" className="gap-1">
        <TriangleAlert className="size-3" aria-hidden="true" />
        Failed
      </Pill>
    </div>
  );
}

function LongContent() {
  return (
    <div className="grid w-48 gap-3 rounded-md border border-dashed p-3">
      <Pill variant="secondary">Awaiting review by the legal desk before publication</Pill>
      <Pill variant="outline">Averyveryverylongunbrokenlabelwithoutanyspaces</Pill>
    </div>
  );
}

function VariantsHelper() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <a href="#plan" className={pillVariants({ variant: 'default' })}>
        Link (default)
      </a>
      <a href="#plan" className={pillVariants({ variant: 'outline' })}>
        Link (outline)
      </a>
      <button type="button" className={pillVariants({ variant: 'secondary' })}>
        Button (secondary)
      </button>
    </div>
  );
}

const MEMBERS = [
  { name: 'Hollis Grant', role: 'Owner', variant: 'default' },
  { name: 'Mira Okafor', role: 'Editor', variant: 'secondary' },
  { name: 'Teodor Lindqvist', role: 'Invited', variant: 'outline' },
  { name: 'Sam Rivera', role: 'Suspended', variant: 'destructive' },
] as const;

function InList() {
  return (
    <ul className="max-w-sm divide-y rounded-md border text-sm">
      {MEMBERS.map((member) => (
        <li key={member.name} className="flex items-center justify-between gap-4 px-3 py-2">
          <span>{member.name}</span>
          <Pill variant={member.variant}>{member.role}</Pill>
        </li>
      ))}
    </ul>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Pill',
  description: 'A text label in a rounded pill: a status, a role, a plan name. Counts and corner badges are `Badge`.',
  covers: ['Pill', 'pillVariants'],
  stories: [
    { name: 'Variants', render: Variants },
    { name: 'With icon', description: 'Icon size and gap come from the story; the pill sets neither.', render: WithIcon },
    { name: 'Long content', description: 'In a 12rem container.', render: LongContent },
    {
      name: 'pillVariants',
      description: 'The class helper on focusable elements, where the hover and focus styles apply.',
      render: VariantsHelper,
    },
    { name: 'In a list', render: InList },
  ],
});
