import { useEditorI18n } from '../../i18n/useEditorI18n';
import { AlertTriangle, ArrowRight, Check, Sparkles, X } from 'lucide-react';
import { cn } from '@publikit/utils';
import { useBlockEditorAi, type BlockEditorAiPreviewMode } from '../BlockEditorAiContext';
import { diffWords } from '../lib/aiTextDiff';
import { formatDurationMs } from '../lib/formatDuration';
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, ScrollArea } from '@publikit/ui';

function DiffColumn({
  tokens,
  emptyLabel,
}: {
  tokens: Array<{ type: 'same' | 'added' | 'removed'; text: string }>;
  emptyLabel: string;
}) {
  if (tokens.length === 0) {
    return <p className="text-sm text-muted-foreground/60 italic px-1">{emptyLabel}</p>;
  }

  return (
    <p className="text-[15px] leading-relaxed whitespace-pre-wrap break-words text-foreground/90">
      {tokens.map((token, index) => (
        <span
          key={`${token.type}-${index}`}
          className={cn(
            'transition-colors duration-200',
            token.type === 'added' && 'bg-success/15 text-success rounded-[3px] px-0.5 mx-[1px] font-medium',
            token.type === 'removed' && 'bg-destructive/15 text-destructive line-through rounded-[3px] px-0.5 mx-[1px] opacity-80',
          )}
        >
          {token.text}
        </span>
      ))}
    </p>
  );
}

function previewTitleKey(mode: BlockEditorAiPreviewMode): string {
  if (mode === 'summarize') {
    return 'ai.preview.summarizeTitle';
  }
  if (mode === 'generate_title') {
    return 'ai.preview.generateTitleTitle';
  }
  return `ai.preview.${mode}Title`;
}

function previewSourceKey(source: string | undefined): string | null {
  if (source === 'local') {
    return 'ai.preview.sourceLocal';
  }
  if (source === 'cloud') {
    return 'ai.preview.sourceCloud';
  }
  return null;
}

export function BlockEditorAiTextPreviewDialog() {
  const { t } = useEditorI18n();
    const {
    textPreview,
    collaborationActive,
    acceptTextPreview,
    rejectTextPreview,
    isPending,
  } = useBlockEditorAi();

  if (!textPreview) {
    return null;
  }

  const { originalTokens, proposedTokens } = diffWords(textPreview.original, textPreview.proposed);
  const sourceLabelKey = previewSourceKey(textPreview.source);

  return (
    <Dialog open onOpenChange={(open) => !open && rejectTextPreview()}>
      <DialogContent className="max-w-4xl max-h-[85vh] overflow-hidden flex flex-col p-0 sm:rounded-2xl border-border/50 shadow-2xl">
        <div className="px-6 pt-6 pb-4 bg-gradient-to-b from-primary/5 to-transparent">
          <DialogHeader>
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 ring-1 ring-primary/30">
                <Sparkles className="h-6 w-6 text-primary" aria-hidden />
              </div>
              <div className="space-y-1.5">
                <DialogTitle className="text-xl font-semibold tracking-tight">{t(previewTitleKey(textPreview.mode))}</DialogTitle>
                <DialogDescription className="text-sm">{t('ai.preview.description')}</DialogDescription>
                {(textPreview.durationMs != null || textPreview.inferenceMs != null || sourceLabelKey) && (
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    {textPreview.durationMs != null && (
                      <span className="inline-flex items-center rounded-full border border-border/60 bg-background/80 px-2.5 py-0.5 text-xs font-medium text-muted-foreground shadow-sm">
                        {t('ai.preview.durationTotal', {
                          duration: formatDurationMs(textPreview.durationMs),
                        })}
                      </span>
                    )}
                    {textPreview.inferenceMs != null && (
                      <span className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                        {t('ai.preview.durationInference', {
                          duration: formatDurationMs(textPreview.inferenceMs),
                        })}
                      </span>
                    )}
                    {sourceLabelKey && (
                      <span className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                        {t(sourceLabelKey)}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </DialogHeader>
        </div>

        <div className="flex-1 overflow-hidden flex flex-col px-6 pb-2 min-h-0">
          {collaborationActive && (
            <div className="mb-4 flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-foreground shadow-sm">
              <AlertTriangle className="h-5 w-5 shrink-0 text-foreground" aria-hidden />
              <span className="leading-relaxed">{t('ai.warnings.collaborationActive')}</span>
            </div>
          )}

          <div className="relative flex min-h-0 flex-1 flex-col gap-4 overflow-hidden md:flex-row md:gap-5">
            {/* Before */}
            <div className="flex min-h-0 flex-1 flex-col rounded-xl border border-border/60 bg-muted/10 shadow-sm">
              <div className="flex items-center gap-2.5 border-b border-border/60 bg-muted/30 px-4 py-3">
                <div className="h-2 w-2 rounded-full bg-destructive/70 shadow-sm" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  {t('ai.preview.before')}
                </span>
              </div>
              <ScrollArea className="max-h-64 md:max-h-[400px]">
                <div className="p-5">
                  <DiffColumn tokens={originalTokens} emptyLabel={t('ai.preview.empty')} />
                </div>
              </ScrollArea>
            </div>

            {/* Arrow Indicator (Desktop) */}
            <div className="hidden md:flex shrink-0 items-center justify-center">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-background text-muted-foreground shadow-sm ring-1 ring-border/60 z-10">
                <ArrowRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
              </div>
            </div>

            {/* After */}
            <div className="flex min-h-0 flex-1 flex-col rounded-xl border border-primary/20 bg-primary/5 shadow-sm">
              <div className="flex items-center gap-2.5 border-b border-primary/20 bg-primary/10 px-4 py-3">
                <div className="h-2 w-2 rounded-full bg-success/70 shadow-sm" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                  {t('ai.preview.after')}
                </span>
              </div>
              <ScrollArea className="max-h-64 md:max-h-[400px]">
                <div className="p-5">
                  <DiffColumn tokens={proposedTokens} emptyLabel={t('ai.preview.empty')} />
                </div>
              </ScrollArea>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 bg-muted/30 border-t border-border/50 mt-2">
          <DialogFooter className="gap-3 sm:gap-2">
            <Button
              variant="ghost"
              onClick={rejectTextPreview}
              disabled={isPending}
              className="rounded-full px-6 hover:bg-muted/80 font-medium"
            >
              <X className="me-2 h-4 w-4" aria-hidden />
              {t('ai.preview.reject')}
            </Button>
            <Button
              onClick={acceptTextPreview}
              disabled={isPending}
              className="rounded-full px-8 font-medium"
            >
              <Check className="me-2 h-4 w-4" aria-hidden />
              {t('ai.preview.accept')}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
