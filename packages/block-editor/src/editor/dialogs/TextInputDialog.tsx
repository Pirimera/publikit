import { useId, useState } from 'react';
import { useEditorI18n } from '../../i18n/useEditorI18n';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
} from '@publikit/ui';

export interface TextInputDialogProps {
  open: boolean;
  title: string;
  description: string;
  inputLabel: string;
  /** `url` brings up the URL keyboard on touch devices. */
  inputType?: 'text' | 'url';
  initialValue?: string;
  applyLabel?: string;
  allowEmptyRemove?: boolean;
  removeLabel?: string;
  onApply: (url: string) => void;
  onRemove?: () => void;
  onCancel: () => void;
}

/** One-field dialog for a link, embed URL, alt text or caption. */
export function TextInputDialog({
  open,
  title,
  description,
  inputLabel,
  inputType = 'text',
  initialValue = '',
  applyLabel,
  allowEmptyRemove = false,
  removeLabel,
  onApply,
  onRemove,
  onCancel,
}: TextInputDialogProps) {
  const { t } = useEditorI18n();
  const inputId = useId();
  const [value, setValue] = useState(initialValue);
  const [syncedProps, setSyncedProps] = useState({ open, initialValue });

  // Re-seed the draft whenever the dialog (re)opens or the target value changes while open.
  if (syncedProps.open !== open || syncedProps.initialValue !== initialValue) {
    setSyncedProps({ open, initialValue });
    if (open) {
      setValue(initialValue);
    }
  }

  const handleApply = () => {
    const trimmed = value.trim();
    if (!trimmed && allowEmptyRemove && onRemove) {
      onRemove();
      return;
    }
    onApply(trimmed);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className="space-y-2 py-2">
          <label htmlFor={inputId} className="text-sm font-medium">
            {inputLabel}
          </label>
          <Input
            id={inputId}
            type={inputType}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleApply();
              }
            }}
            autoFocus
          />
        </div>
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onCancel}>
            {t('chrome.cancel')}
          </Button>
          {allowEmptyRemove && onRemove ? (
            <Button type="button" variant="outline" onClick={onRemove}>
              {removeLabel ?? t('chrome.linkDialogRemove')}
            </Button>
          ) : null}
          <Button type="button" onClick={handleApply}>
            {applyLabel ?? t('chrome.linkDialogApply')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
