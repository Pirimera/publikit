import { useCallback, useMemo, type KeyboardEvent, type ReactNode } from 'react';
import type { Editor } from '@tiptap/react';
import { BubbleMenu } from '@tiptap/react/menus';
import { Toolbar, ToolbarButton, Tooltip, TooltipContent, TooltipTrigger } from '@publikit/ui';
import type { LucideIcon } from 'lucide-react';

type Placement = 'top' | 'bottom' | 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end';

export interface ContextToolbarProps {
  editor: Editor;
  /** Unique per toolbar, so several bubble menus coexist. */
  pluginKey: string;
  label: string;
  /** Whether the toolbar applies at the current selection. */
  isActive: (editor: Editor) => boolean;
  /** The element the toolbar anchors to; defaults to the selection. */
  findAnchor?: (editor: Editor) => Element | null;
  placement?: Placement;
  children: ReactNode;
}

/**
 * A toolbar that follows a node (table, image, code block, link) while the selection is in it.
 * A press inside it keeps it through the editor blur its popups (menus, dialogs) cause.
 */
export function ContextToolbar({
  editor,
  pluginKey,
  label,
  isActive,
  findAnchor,
  placement = 'top',
  children,
}: ContextToolbarProps) {
  const getReferencedVirtualElement = useCallback(() => {
    const anchor = findAnchor?.(editor) ?? null;
    if (!anchor) return null;
    return {
      getBoundingClientRect: () => anchor.getBoundingClientRect(),
      getClientRects: () => anchor.getClientRects(),
    };
  }, [editor, findAnchor]);

  // BubbleMenu re-dispatches its options whenever these change identity; keep them stable.
  const options = useMemo(
    () => ({ placement, strategy: 'fixed' as const, offset: 8, flip: true, shift: true }),
    [placement],
  );
  const shouldShow = useCallback(({ editor: ed }: { editor: Editor }) => ed.isEditable && isActive(ed), [isActive]);

  const returnToText = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    editor.view.focus();
  };

  return (
    <BubbleMenu
      editor={editor}
      pluginKey={pluginKey}
      options={options}
      getReferencedVirtualElement={findAnchor ? getReferencedVirtualElement : undefined}
      shouldShow={shouldShow}
    >
      <Toolbar
        aria-label={label}
        className="rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-lg"
        onMouseDownCapture={(event) => {
          // Keep the editor selection; inputs inside popups still focus (they portal out).
          if (!(event.target instanceof HTMLInputElement)) event.preventDefault();
        }}
        onKeyDown={returnToText}
      >
        {children}
      </Toolbar>
    </BubbleMenu>
  );
}

export interface ContextToolbarActionProps {
  icon: LucideIcon;
  label: string;
  onAction: () => void;
  disabled?: boolean;
  destructive?: boolean;
}

/** An icon button with its name as a tooltip. */
export function ContextToolbarAction({ icon: Icon, label, onAction, disabled, destructive }: ContextToolbarActionProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <ToolbarButton
            disabled={disabled}
            onClick={onAction}
            className={destructive ? 'hover:bg-destructive/10 hover:text-destructive' : undefined}
          >
            <Icon aria-hidden />
          </ToolbarButton>
        }
      />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
