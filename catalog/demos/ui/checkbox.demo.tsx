import { useId, useState } from 'react';
import { Button, Checkbox, Label } from '@publikit/ui';
import { defineDemo } from '../../kit';

function States() {
  return (
    <div className="flex flex-wrap items-center gap-6">
      <Checkbox aria-label="Unchecked" />
      <Checkbox aria-label="Checked" defaultChecked />
      <Checkbox aria-label="Indeterminate" defaultChecked="indeterminate" />
      <Checkbox aria-label="Disabled" disabled />
      <Checkbox aria-label="Disabled and checked" disabled defaultChecked />
      <Checkbox aria-label="Disabled and indeterminate" disabled defaultChecked="indeterminate" />
      <Checkbox aria-label="Read-only and checked" readOnly defaultChecked />
    </div>
  );
}

function WithLabel() {
  const id = useId();
  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-2">
        <Checkbox id={`${id}-digest`} defaultChecked />
        <Label htmlFor={`${id}-digest`}>Send me the weekly digest</Label>
      </div>
      <div className="flex items-center gap-2">
        <Checkbox id={`${id}-locked`} disabled />
        <Label htmlFor={`${id}-locked`}>Disabled option</Label>
      </div>
      <div className="flex max-w-sm items-start gap-2">
        <Checkbox id={`${id}-terms`} className="mt-0.5" />
        <div className="grid gap-1">
          <Label htmlFor={`${id}-terms`} className="leading-snug">
            I confirm that I have the right to publish every image in this story, including the ones supplied by
            agencies
          </Label>
          <p className="text-xs text-muted-foreground">A label that wraps, with helper text below it.</p>
        </div>
      </div>
    </div>
  );
}

function Controlled() {
  const id = useId();
  const [checked, setChecked] = useState(false);
  return (
    <div className="flex items-center gap-4">
      <div className="flex items-center gap-2">
        <Checkbox id={id} checked={checked} onCheckedChange={(next) => setChecked(next === true)} />
        <Label htmlFor={id}>Notify the author</Label>
      </div>
      <Button size="sm" variant="outline" onClick={() => setChecked((value) => !value)}>
        Toggle from outside
      </Button>
      <span className="text-xs text-muted-foreground">{checked ? 'checked' : 'unchecked'}</span>
    </div>
  );
}

const SECTIONS = ['Politics', 'Economy', 'Sports', 'Culture'] as const;

function SelectAll() {
  const id = useId();
  const [selected, setSelected] = useState<readonly string[]>(['Politics', 'Sports']);
  const allChecked = selected.length === SECTIONS.length;
  const parentState = allChecked ? true : selected.length > 0 ? 'indeterminate' : false;
  return (
    <div className="grid gap-3">
      <div className="flex items-center gap-2">
        <Checkbox
          id={`${id}-all`}
          checked={parentState}
          onCheckedChange={(next) => setSelected(next === true ? SECTIONS : [])}
        />
        <Label htmlFor={`${id}-all`}>All sections</Label>
      </div>
      <div className="grid gap-3 ps-6">
        {SECTIONS.map((section) => (
          <div key={section} className="flex items-center gap-2">
            <Checkbox
              id={`${id}-${section}`}
              checked={selected.includes(section)}
              onCheckedChange={(next) =>
                setSelected((current) =>
                  next === true ? [...current, section] : current.filter((item) => item !== section),
                )
              }
            />
            <Label htmlFor={`${id}-${section}`}>{section}</Label>
          </div>
        ))}
      </div>
    </div>
  );
}

function InAForm() {
  const id = useId();
  const [submitted, setSubmitted] = useState('Nothing submitted yet');
  return (
    <form
      className="grid max-w-sm gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setSubmitted(`terms=${String(data.get('terms'))}, newsletter=${String(data.get('newsletter'))}`);
      }}
    >
      <div className="flex items-center gap-2">
        <Checkbox id={`${id}-terms`} name="terms" value="accepted" required />
        <Label htmlFor={`${id}-terms`}>Accept the terms (required)</Label>
      </div>
      <div className="flex items-center gap-2">
        <Checkbox id={`${id}-news`} name="newsletter" value="yes" defaultChecked />
        <Label htmlFor={`${id}-news`}>Subscribe to the newsletter</Label>
      </div>
      <div className="flex items-center gap-3">
        <Button type="submit" size="sm">
          Submit
        </Button>
        <Button type="reset" size="sm" variant="ghost">
          Reset
        </Button>
        <span className="text-xs text-muted-foreground">{submitted}</span>
      </div>
    </form>
  );
}

function CustomLook() {
  return (
    <div className="flex items-center gap-6">
      <Checkbox aria-label="Large" defaultChecked className="size-6 rounded-md" indicatorClassName="[&>svg]:size-5" />
      <Checkbox
        aria-label="Round"
        defaultChecked
        className="rounded-full"
        indicatorClassName="[&>svg]:size-3 h-full"
      />
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Checkbox',
  description: 'A box that is checked, unchecked or indeterminate.',
  covers: ['Checkbox'],
  stories: [
    {
      name: 'States',
      description:
        'Unchecked, checked, indeterminate, the same three disabled (unchecked first), and read-only. No labels, so each has an `aria-label`.',
      render: States,
    },
    { name: 'With a label', render: WithLabel },
    { name: 'Controlled', render: Controlled },
    { name: 'Select all', description: 'A parent that shows indeterminate while some children are checked.', render: SelectAll },
    { name: 'In a form', description: '`name`, `value` and `required` take part in a native form.', render: InAForm },
    { name: 'Custom look', description: '`className` sizes the box, `indicatorClassName` the mark.', render: CustomLook },
  ],
});
