import { cn } from '@publikit/utils';
import { useEditorI18n } from '../../i18n/useEditorI18n';
import { useBlockEditorComposer } from '../composer/BlockEditorComposerContext';

const LEVEL_INDENT: Record<number, string> = {
  1: 'ps-2',
  2: 'ps-5',
  3: 'ps-8',
};

/** Table of contents for the live document; clicking a heading moves the caret there. */
export function BlockEditorOutline({ className }: { className?: string }) {
  const { t } = useEditorI18n();
  const { outline, goToHeading } = useBlockEditorComposer();

  if (!outline.length) {
    return <p className={cn('px-2 py-3 text-sm text-muted-foreground', className)}>{t('sidebar.outlineEmpty')}</p>;
  }

  return (
    <nav aria-label={t('sidebar.outline')} className={className}>
      <ol className="space-y-0.5">
        {outline.map((heading) => (
          <li key={heading.pos}>
            <button
              type="button"
              onClick={() => goToHeading(heading.pos)}
              className={cn(
                'w-full truncate rounded-md py-1.5 pe-2 text-start text-sm text-foreground/80 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                LEVEL_INDENT[heading.level] ?? 'ps-8',
                heading.level === 1 && 'font-medium text-foreground',
              )}
            >
              {heading.text}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
