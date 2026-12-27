import { Textarea } from '@publikit/ui';
import { BlockEditorAiTitleToolbar } from '../../ai/ui/BlockEditorAiTitleToolbar';
import { useEditorFeatureFlags } from '../../host/BlockEditorRootContext';
import { textMarkClassName, type TextMark } from '../../editor/extensions/TextMarks';
import { useEditorI18n } from '../../i18n/useEditorI18n';
import { useBlockEditorComposer } from '../composer/BlockEditorComposerContext';

const TITLE_TEXT_CLASS = 'px-0 py-2 text-3xl font-bold md:text-3xl';

/** The title cut at its marks; where two overlap, the later one starts after the earlier. */
function splitTitle(title: string, marks: readonly TextMark[]) {
  const pieces: Array<{ from: number; text: string; mark?: TextMark }> = [];
  let end = 0;
  for (const mark of [...marks].sort((a, b) => a.from - b.from)) {
    const from = Math.max(mark.from, end);
    if (mark.to <= from) continue;
    if (from > end) pieces.push({ from: end, text: title.slice(end, from) });
    pieces.push({ from, text: title.slice(from, mark.to), mark });
    end = mark.to;
  }
  if (end < title.length) pieces.push({ from: end, text: title.slice(end) });
  return pieces;
}

/** The title is a plain text field, so its marks are drawn on an invisible copy behind it. */
function TitleMarks({ title, marks }: { title: string; marks: readonly TextMark[] }) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-0 whitespace-pre-wrap break-words text-transparent ${TITLE_TEXT_CLASS}`}
    >
      {splitTitle(title, marks).map(({ from, text, mark }) => (
        <span key={from} className={mark ? textMarkClassName(mark) : undefined}>
          {text}
        </span>
      ))}
    </div>
  );
}

export function BlockEditorTitle() {
  const { t } = useEditorI18n();
  const flags = useEditorFeatureFlags();
  const {
    title,
    contentPlainText,
    isReadOnly,
    setTitle,
    titleInputRef,
    titleMarks,
  } = useBlockEditorComposer();

  return (
    <div className="px-4 pt-6 pb-4 shrink-0 relative">
      <div className="relative">
        {titleMarks.length > 0 ? <TitleMarks title={title} marks={titleMarks} /> : null}
        <Textarea
          ref={titleInputRef}
          autoResize
          value={title}
          onValueChange={setTitle}
          placeholder={t('chrome.titlePlaceholder')}
          rows={1}
          disabled={isReadOnly}
          className="min-h-0 w-full resize-none overflow-hidden relative rounded-none border-0 bg-transparent px-0 py-2 text-3xl font-bold shadow-none ring-offset-0 placeholder:text-muted-foreground focus-visible:ring-0 focus-visible:ring-offset-0 disabled:cursor-default disabled:opacity-100 md:text-3xl"
        />
      </div>
      {flags.enableHeadlineGeneration && (
        <BlockEditorAiTitleToolbar
          textareaRef={titleInputRef}
          title={title}
          contentContext={contentPlainText}
          disabled={isReadOnly}
          onApplyTitle={setTitle}
        />
      )}
    </div>
  );
}
