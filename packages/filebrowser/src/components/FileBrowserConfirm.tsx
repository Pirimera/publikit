import { Button, type ButtonProps } from '@publikit/ui';
import { useFileBrowserContext } from '../lib/context';

export type FileBrowserConfirmProps = Omit<ButtonProps, 'onClick' | 'type' | 'disabled'>;

/**
 * Confirms the selection (`onConfirm()` with no argument). Disabled until the selection fits the
 * mode, and while the browser is loading or busy or when the root sets `confirmDisabled`. Shows
 * `labels.busy` while busy, otherwise its children or `labels.confirm`.
 */
export function FileBrowserConfirm({ children, ...props }: FileBrowserConfirmProps) {
  const { canConfirm, busy, labels, onConfirm } = useFileBrowserContext('FileBrowserConfirm');
  return (
    <Button
      {...props}
      type="button"
      disabled={!canConfirm}
      onClick={() => onConfirm()}
    >
      {busy ? labels.busy : (children ?? labels.confirm)}
    </Button>
  );
}
