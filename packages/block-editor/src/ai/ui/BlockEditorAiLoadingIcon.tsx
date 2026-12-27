import { Sparkles } from 'lucide-react';
import { cn } from '@publikit/utils';

export type BlockEditorAiLoadingIconSize = 'xs' | 'sm' | 'md';

const sizeClasses: Record<BlockEditorAiLoadingIconSize, string> = {
  xs: 'h-3 w-3',
  sm: 'h-3.5 w-3.5',
  md: 'h-4 w-4',
};

export interface BlockEditorAiLoadingIconProps {
  className?: string;
  size?: BlockEditorAiLoadingIconSize;
  label?: string;
}

/** Colorful AI-style loading indicator for editor toolbars (replaces generic spinners). */
export function BlockEditorAiLoadingIcon({
  className,
  size = 'md',
  label = 'Loading',
}: BlockEditorAiLoadingIconProps) {
  const sizeClass = sizeClasses[size];

  return (
    <span
      role="status"
      aria-label={label}
      className={cn('block-editor-ai-loading relative inline-flex shrink-0 items-center justify-center', sizeClass, className)}
    >
      <span className="block-editor-ai-loading__ring absolute rounded-full" aria-hidden />
      <Sparkles
        className={cn('block-editor-ai-loading__core relative z-10', sizeClass)}
        strokeWidth={2.25}
        aria-hidden
      />
    </span>
  );
}
