import { Ban, Check, Contrast, SlidersHorizontal } from 'lucide-react';
import { cn } from '@publikit/utils';
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@publikit/ui';
import type { ContrastCategory, ContrastLevel } from '../lib/contrast';
import { fillLabel } from '../lib/labels';
import type { ColorPickerLabels } from '../types';

const CATEGORIES: ContrastCategory[] = ['auto', 'large-text', 'normal-text', 'graphics'];
const LEVELS: ContrastLevel[] = ['AA', 'AAA'];

const GROUP_LABEL_CLASS = 'text-[10px] font-medium uppercase tracking-wide text-muted-foreground';

function categoryLabel(category: ContrastCategory, labels: ColorPickerLabels): string {
  switch (category) {
    case 'auto':
      return labels.contrastCategoryAuto;
    case 'large-text':
      return labels.contrastCategoryLargeText;
    case 'normal-text':
      return labels.contrastCategoryNormalText;
    case 'graphics':
      return labels.contrastCategoryGraphics;
    default: {
      const _exhaustive: never = category;
      return _exhaustive;
    }
  }
}

function levelLabel(level: ContrastLevel, labels: ColorPickerLabels): string {
  switch (level) {
    case 'AA':
      return labels.contrastLevelAa;
    case 'AAA':
      return labels.contrastLevelAaa;
    default: {
      const _exhaustive: never = level;
      return _exhaustive;
    }
  }
}

/** `4.50 : 1`, isolated so it reads left to right in every language. */
function ratioText(ratio: number | string): string {
  return `\u2066${ratio} : 1\u2069`;
}

export function ContrastBar({
  ratio,
  passes,
  category,
  disabled,
  effectiveLevel,
  aaaAvailable,
  thresholdFor,
  labels,
  className,
  menuClassName,
  onCategoryChange,
  onLevelChange,
}: {
  ratio: number;
  passes: boolean;
  category: ContrastCategory;
  disabled?: boolean;
  /** Level actually applied — what the badge and curve reflect. */
  effectiveLevel: ContrastLevel;
  aaaAvailable: boolean;
  thresholdFor: (level: ContrastLevel) => number;
  labels: ColorPickerLabels;
  className?: string;
  menuClassName?: string;
  onCategoryChange: (category: ContrastCategory) => void;
  onLevelChange: (level: ContrastLevel) => void;
}) {
  // Do not display a failing value such as 4.499 as the passing threshold 4.50.
  const reading = (Math.floor(ratio * 100) / 100).toFixed(2);
  const result = passes ? labels.contrastPass : labels.contrastFail;
  return (
    <div
      role="group"
      className={cn('flex items-center justify-between gap-2 text-[11px] text-muted-foreground', className)}
      data-slot="color-picker-contrast"
      aria-label={labels.contrast}
    >
      <div className="flex items-center gap-1.5 font-mono tabular-nums">
        <Contrast className="h-3.5 w-3.5 shrink-0" aria-hidden />
        <span dir="ltr">{reading} : 1</span>
      </div>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {fillLabel(labels.contrastStatus, { ratio: ratioText(reading), result, level: effectiveLevel })}
      </div>
      <div className="flex items-center gap-0.5">
        <div
          className={cn(
            'flex items-center gap-1 rounded-full px-1.5 py-px font-semibold tracking-wide',
            passes ? 'bg-success/10 text-foreground' : 'bg-muted text-muted-foreground',
          )}
          title={result}
        >
          {passes ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Ban className="h-3.5 w-3.5" aria-hidden />}
          <span>{effectiveLevel}</span>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger
            disabled={disabled}
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                className="ms-0.5 text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
                aria-label={labels.contrastSettings}
              >
                <SlidersHorizontal className="h-3 w-3" />
              </Button>
            }
          />
          <DropdownMenuContent align="end" className={cn('w-56', menuClassName)} data-slot="color-picker-contrast-menu">
            <DropdownMenuRadioGroup
              value={category}
              onValueChange={(next) => {
                const found = CATEGORIES.find((item) => item === next);
                if (found) onCategoryChange(found);
              }}
            >
              <DropdownMenuLabel className={GROUP_LABEL_CLASS}>{labels.contrastCategory}</DropdownMenuLabel>
              {CATEGORIES.map((item) => (
                <DropdownMenuRadioItem key={item} value={item} className="text-xs">
                  {categoryLabel(item, labels)}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            <DropdownMenuRadioGroup
              value={effectiveLevel}
              onValueChange={(next) => {
                const found = LEVELS.find((item) => item === next);
                if (found) onLevelChange(found);
              }}
            >
              <DropdownMenuLabel className={GROUP_LABEL_CLASS}>{labels.contrastLevelGroup}</DropdownMenuLabel>
              {LEVELS.map((item) => {
                const unavailable = item === 'AAA' && !aaaAvailable;
                return (
                  <DropdownMenuRadioItem key={item} value={item} disabled={unavailable} className="gap-2 text-xs">
                    <span className="min-w-0 flex-1">
                      {fillLabel(labels.contrastLevelOption, {
                        level: levelLabel(item, labels),
                        threshold: ratioText(thresholdFor(item)),
                      })}
                    </span>
                    {unavailable && (
                      <span className="shrink-0 text-[10px] text-muted-foreground">{labels.contrastLevelUnavailable}</span>
                    )}
                  </DropdownMenuRadioItem>
                );
              })}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
