import { Plus, Trash2 } from 'lucide-react';
import { useEditorI18n } from '../../i18n/useEditorI18n';
import { Button, Input } from '@publikit/ui';
import { stopNodeViewInputPropagation } from '../../lib/nodeViewGuards';

export interface StructuredField {
  key: string;
  /** Short visible label (placeholder); may be an abbreviation such as `GF`. */
  label: string;
  /** Full accessible name when `label` is abbreviated. */
  ariaLabel?: string;
  type?: 'text' | 'number' | 'select';
  /** Choices for `type: 'select'`; `value` is what the row stores. */
  options?: ReadonlyArray<{ value: string; label: string }>;
}

interface StructuredRowsEditorProps<T extends Record<string, unknown>> {
  rows: T[];
  fields: StructuredField[];
  disabled?: boolean;
  createEmpty: () => T;
  onChange: (rows: T[]) => void;
}

/**
 * End-user editor for array-of-object attrs (replaces raw JSON textareas).
 */
export function StructuredRowsEditor<T extends Record<string, unknown>>({
  rows,
  fields,
  disabled = false,
  createEmpty,
  onChange,
}: StructuredRowsEditorProps<T>) {
  const { t } = useEditorI18n();

  const updateCell = (index: number, key: string, value: string) => {
    const field = fields.find((f) => f.key === key);
    const next = rows.map((row, i) => {
      if (i !== index) return row;
      const parsed =
        field?.type === 'number' ? (value === '' ? 0 : Number(value) || 0) : value;
      return { ...row, [key]: parsed };
    });
    onChange(next);
  };

  return (
    <div className="space-y-2" onMouseDown={stopNodeViewInputPropagation}>
      {rows.length === 0 ? (
        <p className="text-xs text-muted-foreground">{t('structuredEditor.empty')}</p>
      ) : (
        <div className="space-y-2">
          {rows.map((row, index) => (
            <div
              key={index}
              className="grid gap-2 rounded-md border border-border p-2"
              style={{ gridTemplateColumns: `repeat(${fields.length}, minmax(0, 1fr)) auto` }}
            >
              {fields.map((field) =>
                field.type === 'select' ? (
                  <select
                    key={field.key}
                    value={String(row[field.key] ?? '')}
                    disabled={disabled}
                    aria-label={field.ariaLabel ?? field.label}
                    onChange={(e) => updateCell(index, field.key, e.target.value)}
                    onKeyDown={stopNodeViewInputPropagation}
                    className="h-8 min-w-0 rounded-md border border-input bg-background px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                  >
                    {(field.options ?? []).map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <Input
                    key={field.key}
                    type={field.type === 'number' ? 'number' : 'text'}
                    value={String(row[field.key] ?? '')}
                    disabled={disabled}
                    placeholder={field.label}
                    aria-label={field.ariaLabel ?? field.label}
                    onChange={(e) => updateCell(index, field.key, e.target.value)}
                    onKeyDown={stopNodeViewInputPropagation}
                    className="h-8 text-xs"
                  />
                ),
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0"
                disabled={disabled}
                aria-label={t('structuredEditor.removeRow')}
                onClick={() => onChange(rows.filter((_, i) => i !== index))}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
        </div>
      )}
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={disabled}
        onClick={() => onChange([...rows, createEmpty()])}
      >
        <Plus className="me-1 h-3.5 w-3.5" />
        {t('structuredEditor.addRow')}
      </Button>
    </div>
  );
}
