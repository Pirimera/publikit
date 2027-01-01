interface FieldValuesProps {
  name?: string;
  value?: string | readonly string[];
  disabled?: boolean;
  form?: string;
}

/** Composite controls submit one entry per committed value, like a native multiple select. */
export function FieldValues({ name, value, disabled, form }: FieldValuesProps) {
  if (!name || disabled || value === undefined) return null;
  const values = typeof value === 'string' ? [value] : value;
  return values.map((item) => <input key={item} type="hidden" name={name} value={item} form={form} />);
}
