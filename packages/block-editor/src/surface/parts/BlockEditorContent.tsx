import { ScrollArea } from '@publikit/ui';
import { TipTapEditor } from '../../editor/TipTapEditor';
import { useEditorI18n } from '../../i18n/useEditorI18n';
import { useBlockEditorSession, useResolvedEntityNames } from '../../session';
import { useBlockEditorComposer } from '../composer/BlockEditorComposerContext';
import { ReadOnlyNotice } from './ReadOnlyNotice';

export function BlockEditorContent() {
  const { t } = useEditorI18n();
  const { entity } = useBlockEditorSession();
  const { lockedByName } = useResolvedEntityNames(entity);
  const {
    content,
    setContent,
    onJsonChange,
    isReadOnly,
    isLockedByOther,
    collaborationEnabled,
    ydoc,
    provider,
    canSeedCollaborativeContent,
    currentUser,
    onEditorReady,
    onContentError,
  } = useBlockEditorComposer();

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background">
      {isReadOnly && isLockedByOther && (
        <ReadOnlyNotice lockedByName={lockedByName} />
      )}

      <ScrollArea className="flex-1">
        <TipTapEditor
          content={content}
          onChange={setContent}
          onJsonChange={onJsonChange}
          placeholder={t('chrome.editorPlaceholder')}
          className="min-h-full"
          readOnly={isReadOnly}
          collaborationEnabled={collaborationEnabled}
          ydoc={ydoc}
          provider={provider}
          canSeedCollaborativeContent={canSeedCollaborativeContent}
          currentUser={currentUser}
          onContentError={onContentError}
          onEditorReady={onEditorReady}
        />
      </ScrollArea>
    </div>
  );
}
