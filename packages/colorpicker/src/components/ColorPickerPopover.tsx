import type { ReactNode } from 'react';
import { Popover } from '@publikit/ui';
import { ColorPickerPopoverContext, useColorPickerContext } from '../lib/picker-context';

export interface ColorPickerPopoverProps {
  /** Controlled open state; leave out for a popover that opens from its trigger on its own. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** A `ColorPickerTrigger` and a `ColorPickerContent`. */
  children: ReactNode;
}

/** Opens the panel from a trigger. The color joins the recent colors when it closes. */
export function ColorPickerPopover({ open, defaultOpen, onOpenChange, children }: ColorPickerPopoverProps) {
  const { pushRecent } = useColorPickerContext('ColorPickerPopover');
  return (
    <ColorPickerPopoverContext.Provider value>
      <Popover
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={(next) => {
          if (!next) pushRecent();
          onOpenChange?.(next);
        }}
      >
        {children}
      </Popover>
    </ColorPickerPopoverContext.Provider>
  );
}
