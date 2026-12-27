import type { ReactNode } from 'react';
import { Button } from '@publikit/ui';

interface ChoiceProps<T extends string | number> {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (value: T) => void;
}

/** A labelled row of toggle buttons: the story's own knob for one prop. */
export function Choice<T extends string | number>({ label, value, options, onChange }: ChoiceProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-1">
      <span className="me-1 text-xs text-muted-foreground">{label}</span>
      {options.map((option) => (
        <Button
          key={option}
          size="xs"
          variant={option === value ? 'secondary' : 'ghost'}
          aria-pressed={option === value}
          onClick={() => onChange(option)}
        >
          {String(option)}
        </Button>
      ))}
    </div>
  );
}

/** A full-height story: knobs on top, the view filling what is left. */
export function Stage({ controls, children }: { controls?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex h-full flex-col">
      {controls && <div className="flex shrink-0 flex-wrap items-center gap-4 border-b px-4 py-2">{controls}</div>}
      <div className="min-h-0 flex-1">{children}</div>
    </div>
  );
}
