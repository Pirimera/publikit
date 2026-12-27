import { useEffect, useRef } from 'react';
import { Check, X } from 'lucide-react';
import { Button, Textarea } from '@publikit/ui';
import { cn } from '@publikit/utils';
import { fieldShellClassName } from './field-shell';
import { useActivityLabels } from './labels-context';

export interface ActivityCommentEditFormProps {
  value: string;
  onValueChange: (value: string) => void;
  onSave: () => void;
  onCancel: () => void;
  submitting?: boolean;
  className?: string;
}

/** Inline edit for a comment body: Enter saves, Shift+Enter adds a line, Escape cancels. */
export function ActivityCommentEditForm({
  value,
  onValueChange,
  onSave,
  onCancel,
  submitting = false,
  className,
}: ActivityCommentEditFormProps) {
  const labels = useActivityLabels();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    // The form replaces a comment the user just chose to edit, so it is already in view:
    // focusing must not scroll the page (a form mounted off-screen would yank it there).
    el.focus({ preventScroll: true });
    const end = el.value.length;
    el.setSelectionRange(end, end);
  }, []);

  return (
    <div className={cn(fieldShellClassName, 'w-full p-2', className)}>
      <Textarea
        ref={textareaRef}
        variant="ghost"
        autoResize
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (value.trim()) onSave();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            onCancel();
          }
        }}
        disabled={submitting}
        aria-label={labels.editComment}
        className="max-h-40 min-h-10"
      />
      <div className="flex items-center justify-end gap-1">
        <Button type="button" variant="ghost" size="icon-xs" onClick={onCancel} disabled={submitting} aria-label={labels.cancel}>
          <X />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          className="text-primary"
          onClick={onSave}
          disabled={submitting || !value.trim()}
          aria-label={labels.save}
        >
          <Check />
        </Button>
      </div>
    </div>
  );
}
