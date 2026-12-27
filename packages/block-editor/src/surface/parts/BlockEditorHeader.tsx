import type { ReactNode } from 'react';
import {
  MoreHorizontal,
  Printer,
  Save,
  X,
  Lock,
  LockOpen,
  Circle,
  CheckCheck,
  Eye,
  Users,
  Link2,
  Copy,
  Search,
  FileDown,
  FileCode,
} from 'lucide-react';
import { cn } from '@publikit/utils';
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Tooltip,
  TooltipContent,
  TooltipShortcut,
  TooltipTrigger,
} from '@publikit/ui';
import { useBlockEditorAi } from '../../ai/BlockEditorAiContext';
import { BlockEditorAiTextActionsMenu } from '../../ai/ui/BlockEditorAiTextActionsMenu';
import {
  useEditorFeature,
  useEntityType,
  useEditorOptionalComponents,
} from '../../host/BlockEditorRootContext';
import { useEditorI18n } from '../../i18n/useEditorI18n';
import { useBlockEditorSession, useResolvedEntityNames } from '../../session';
import { useBlockEditorComposer } from '../composer/BlockEditorComposerContext';

export interface BlockEditorHeaderProps {
  /** Preset chrome before status chips (e.g. collections toggle). */
  start?: ReactNode;
  /** Preset chrome before the overflow menu (e.g. add-new). */
  end?: ReactNode;
}

export function BlockEditorHeader({ start, end }: BlockEditorHeaderProps) {
  const { t } = useEditorI18n();
  const session = useBlockEditorSession();
  const entity = session.entity;
  const names = useResolvedEntityNames(entity);
  const {
    isReadOnly,
    isLockedByOther,
    enablePublishingActions,
    onStatusChange,
    onPublish,
    onSchedule,
    onToggleCollaboration,
    openPreview,
    copyLink,
    copyId,
    print,
    openFind,
    canExportMarkdown,
    copyMarkdown,
    downloadMarkdown,
    toggleAutoSave,
    runAiTextAction,
    runAiSummarize,
  } = useBlockEditorComposer();
  const { isPending: isAiPending, aiTextEnabled } = useBlockEditorAi();
  const enableWorkflow = useEditorFeature('enableWorkflow');
  const enableAssignees = useEditorFeature('enableAssignees');
  const entityType = useEntityType();
  const {
    HeaderStatus,
    WorkflowStatus,
    AssigneeSelect,
    PublishingWorkflow,
    PublishingStatusBadge,
    PreviewPanel,
  } = useEditorOptionalComponents();

  if (!entity) return null;

  const {
    isSaving,
    justSaved,
    hasLock,
    canEdit,
    remoteEditor,
    isCollaborating,
    collaborationConnected,
    collaborators,
    takeOver,
    closeEntity,
  } = session;

  const lockerName = remoteEditor?.name || names.lockedByName || t('chrome.someone');
  // "You" only when the lock is ours: the composer decides who holds it (lock owner, edit rights).
  const lockIsMine = !isLockedByOther && !remoteEditor;
  const saveStatusLabel = isSaving
    ? t('chrome.saving')
    : justSaved
      ? t('chrome.toasts.saved')
      : t('chrome.saveStatusAuto');
  const saveStatusTooltip = isSaving
    ? t('chrome.savingToCloud')
    : justSaved
      ? t('chrome.savedToCloud')
      : entity.autoSave
        ? t('chrome.autoSaveEnabled')
        : t('chrome.autoSaveDisabled');

  const onTakeOver = !canEdit ? () => void takeOver() : undefined;

  return (
    <div className="@container/editor-chrome flex min-w-0 shrink-0 flex-nowrap items-center gap-1.5 overflow-hidden border-b border-border bg-muted/30 px-3 py-2 sm:gap-2">
      {start}

      <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
        <Tooltip>
          <TooltipTrigger
            render={
              <div
                role="status"
                aria-label={saveStatusTooltip}
                className={cn(
                  'flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-0.5 text-xs transition-colors @[32rem]/editor-chrome:px-2',
                  isSaving
                    ? 'bg-warning/15 text-foreground border-warning/30'
                    : justSaved || entity.autoSave
                      ? 'bg-success/15 text-foreground border-success/30'
                      : 'bg-muted text-muted-foreground border-border',
                )}
              >
                {isSaving ? (
                  <>
                    <Circle className="h-2 w-2 animate-pulse fill-current" aria-hidden />
                    <span className="hidden @[32rem]/editor-chrome:inline">{saveStatusLabel}</span>
                  </>
                ) : justSaved ? (
                  <>
                    <CheckCheck className="h-3 w-3" aria-hidden />
                    <span className="hidden @[32rem]/editor-chrome:inline">{saveStatusLabel}</span>
                  </>
                ) : (
                  <>
                    <Circle
                      className={cn('h-2 w-2', entity.autoSave && 'fill-current')}
                      aria-hidden
                    />
                    <span className="hidden @[32rem]/editor-chrome:inline">{saveStatusLabel}</span>
                  </>
                )}
              </div>
            }
          />
          <TooltipContent>{saveStatusTooltip}</TooltipContent>
        </Tooltip>

        {!isCollaborating && (hasLock || entity.lockedBy || remoteEditor || !canEdit) && (
          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  onClick={!canEdit && onTakeOver ? onTakeOver : onToggleCollaboration}
                  aria-disabled={(!onTakeOver && !onToggleCollaboration) || undefined}
                  aria-label={
                    lockIsMine
                      ? t('chrome.youEditingHint')
                      : onTakeOver
                        ? t('chrome.lockedByTakeOverHint', { name: lockerName })
                        : t('chrome.lockedByHint', { name: lockerName })
                  }
                  className={cn(
                    'flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-0.5 text-xs transition-colors @[32rem]/editor-chrome:px-2',
                    'bg-destructive/15 text-foreground border-destructive/30 hover:bg-destructive/30',
                    (onTakeOver || onToggleCollaboration) && 'cursor-pointer',
                  )}
                >
                  <Lock className="h-3 w-3" aria-hidden />
                  <span className="hidden max-w-[8rem] truncate @[32rem]/editor-chrome:inline">
                    {lockIsMine ? t('chrome.you') : lockerName}
                  </span>
                </button>
              }
            />
            <TooltipContent>
              {lockIsMine
                ? t('chrome.youEditingHint')
                : onTakeOver
                  ? t('chrome.lockedByTakeOverHint', { name: lockerName })
                  : t('chrome.lockedByHint', { name: lockerName })}
            </TooltipContent>
          </Tooltip>
        )}

        {isCollaborating && (
          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  onClick={onToggleCollaboration}
                  aria-disabled={!onToggleCollaboration || undefined}
                  aria-label={
                    collaborationConnected
                      ? t('chrome.collaboratingHint', { count: collaborators.length + 1 })
                      : t('chrome.connecting')
                  }
                  className={cn(
                    'flex items-center gap-1 px-2 py-0.5 rounded-full border text-xs transition-colors',
                    collaborationConnected
                      ? 'bg-success/15 text-foreground border-success/30 hover:bg-success/30'
                      : 'bg-warning/15 text-foreground border-warning/30 hover:bg-warning/30',
                    onToggleCollaboration && 'cursor-pointer',
                  )}
                >
                  <LockOpen className="h-3 w-3" aria-hidden />
                  <Users className="h-3 w-3" aria-hidden />
                  <span>{collaborators.length + 1}</span>
                </button>
              }
            />
            <TooltipContent>
              {collaborationConnected
                ? t('chrome.collaboratingHint', { count: collaborators.length + 1 })
                : t('chrome.connecting')}
            </TooltipContent>
          </Tooltip>
        )}

        {isCollaborating && collaborators.length > 0 && (
          <div className="flex items-center -space-x-2" aria-label={t('chrome.collaborating')}>
            {collaborators.slice(0, 4).map((collaborator) => (
              <Tooltip key={collaborator.id}>
                <TooltipTrigger
                  render={
                    <div
                      className="h-6 w-6 rounded-full border-2 border-background flex items-center justify-center text-[10px] font-medium text-white"
                      // White initials on the collaborator's own presence colour (not a theme surface)
                      style={{ backgroundColor: collaborator.cursorColor }}
                      aria-label={collaborator.name}
                    >
                      {collaborator.avatarUrl ? (
                        <img
                          src={collaborator.avatarUrl}
                          alt=""
                          className="h-full w-full rounded-full object-cover"
                        />
                      ) : (
                        collaborator.name.charAt(0).toUpperCase()
                      )}
                    </div>
                  }
                />
                <TooltipContent>{collaborator.name}</TooltipContent>
              </Tooltip>
            ))}
            {collaborators.length > 4 && (
              <div
                className="h-6 w-6 rounded-full border-2 border-background bg-muted flex items-center justify-center text-[10px] font-medium"
                aria-hidden
              >
                +{collaborators.length - 4}
              </div>
            )}
          </div>
        )}
      </div>

      {enableAssignees && AssigneeSelect ? <AssigneeSelect entityId={entity.id} /> : null}

      {HeaderStatus ? (
        <HeaderStatus entityId={entity.id} />
      ) : enableWorkflow && WorkflowStatus ? (
        <WorkflowStatus
          subjectType={entityType}
          subjectId={entity.id}
          currentStageId={entity.workflowStageId}
          currentStageName={names.workflowStageName}
          currentStageColor={entity.workflowStageColor}
        />
      ) : enablePublishingActions && onStatusChange && PublishingWorkflow ? (
        <PublishingWorkflow
          status={entity.status || 'draft'}
          scheduledAt={entity.scheduledAt}
          onStatusChange={onStatusChange}
          onSchedule={onSchedule}
          onPublish={onPublish}
        />
      ) : PublishingStatusBadge ? (
        <PublishingStatusBadge
          status={entity.status || 'draft'}
          scheduledAt={entity.scheduledAt}
        />
      ) : null}

      {aiTextEnabled && (
        <BlockEditorAiTextActionsMenu
          variant="header"
          disabled={isReadOnly}
          isPending={isAiPending}
          onAction={(mode, targetLocale) => runAiTextAction(mode, targetLocale)}
          onSummarize={runAiSummarize}
        />
      )}

      {PreviewPanel ? (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={openPreview}
                aria-label={t('chrome.previewPrompter')}
              >
                <Eye className="h-4 w-4" />
              </Button>
            }
          />
          <TooltipContent>{t('chrome.previewPrompter')}</TooltipContent>
        </Tooltip>
      ) : null}

      <div className="flex items-center gap-1">
        {end}
        <Tooltip shortcut="mod+f">
          <TooltipTrigger
            render={
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={openFind}>
                <Search className="h-4 w-4" />
              </Button>
            }
          />
          <TooltipContent>
            {t('chrome.find')}
            <TooltipShortcut />
          </TooltipContent>
        </Tooltip>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                aria-label={t('chrome.moreActions')}
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            }
          />
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuItem onSelect={copyLink}>
              <Link2 className="h-4 w-4 me-2" />
              {t('chrome.copyLink')}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={copyId}>
              <Copy className="h-4 w-4 me-2" />
              {t('chrome.copyId')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={print}>
              <Printer className="h-4 w-4 me-2" />
              {t('chrome.print')}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={copyMarkdown} disabled={!canExportMarkdown}>
              <FileCode className="h-4 w-4 me-2" />
              {t('chrome.copyMarkdown')}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={downloadMarkdown} disabled={!canExportMarkdown}>
              <FileDown className="h-4 w-4 me-2" />
              {t('chrome.downloadMarkdown')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={toggleAutoSave}>
              <Save className="h-4 w-4 me-2" />
              {entity.autoSave ? t('chrome.autoSaveOff') : t('chrome.autoSaveOn')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={() => void closeEntity()}
                aria-label={t('chrome.close')}
              >
                <X className="h-4 w-4" />
              </Button>
            }
          />
          <TooltipContent>{t('chrome.close')}</TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
}
