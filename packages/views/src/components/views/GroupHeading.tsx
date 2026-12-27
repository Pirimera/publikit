import { Button } from '@publikit/ui';
import { ChevronDown } from 'lucide-react';
import { cn } from '@publikit/utils';

export function GroupHeading({
  label,
  count,
  collapsed,
  onToggle,
  collapseLabel,
  expandLabel,
}: {
  label: string;
  count: number;
  collapsed: boolean;
  onToggle: () => void;
  collapseLabel: string;
  expandLabel: string;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2 border-b border-border bg-muted/30 px-3 py-1.5">
      <Button
        variant="ghost"
        size="compact"
        type="button"
        className="min-w-0 justify-start gap-2 px-0 text-start"
        aria-expanded={!collapsed}
        title={collapsed ? expandLabel : collapseLabel}
        onClick={onToggle}
      >
        <ChevronDown className={cn('h-3.5 w-3.5 shrink-0 motion-safe:transition-transform', collapsed && '-rotate-90 rtl:rotate-90')} aria-hidden />
        <span className="truncate text-xs font-semibold uppercase text-muted-foreground">{label}</span>
      </Button>
      <span className="shrink-0 text-xs text-muted-foreground">({count})</span>
    </div>
  );
}
