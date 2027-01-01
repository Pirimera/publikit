import { useId, useState, type Ref } from 'react';
import { useFieldControl } from '@ui-sdk/react/field';

export interface FieldTriggerProps {
  id?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  /** Joined with the field's own, which its label focuses the button through. */
  ref?: Ref<HTMLButtonElement>;
}

/**
 * Props for a button that opens a picker and shows its value. In a `Field` it takes the
 * field's id, label, description, validity and disabled state, as every other control does.
 * A label names it together with `value`: a button's name otherwise replaces its content,
 * and the chosen value would go unread.
 */
export function useFieldTrigger(own: FieldTriggerProps, value: string, disabledProp?: boolean) {
  const madeId = useId();
  const field = useFieldControl({ id: own.id });
  const disabled = Boolean(disabledProp || field?.disabled);
  const [open, setOpen] = useState(false);
  // A field can be locked while its menu is open. Unlocking must leave it closed.
  if (disabled && open) setOpen(false);
  const label = own['aria-label'];
  const joined: FieldTriggerProps & { disabled?: unknown; 'data-slot'?: unknown } = field?.props({ ...own }) ?? own;
  // The trigger has its own slot, and `disabled` is returned apart.
  const { disabled: _disabled, 'data-slot': _slot, ...merged } = joined;
  const names = merged['aria-labelledby'];
  const id = merged.id ?? (names ? madeId : undefined);
  return {
    name: field?.name,
    /** Whether a `Field` is around it. */
    inField: field !== null,
    disabled,
    open,
    setOpen,
    /** Whether something besides the value names the button. */
    named: Boolean(label || names),
    props: {
      ...merged,
      id,
      'aria-label': label ? `${label}, ${value}` : undefined,
      'aria-labelledby': names && id && !names.split(' ').includes(id) ? `${names} ${id}` : names,
    },
  };
}