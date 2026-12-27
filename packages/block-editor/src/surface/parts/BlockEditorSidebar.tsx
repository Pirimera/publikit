import { useMemo } from 'react';
import {
  Settings,
  Activity,
  Calendar,
  Clock,
  Radio,
  ListTree,
  SpellCheck2,
  type LucideIcon,
} from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger, ScrollArea, Card } from '@publikit/ui';
import { cn } from '@publikit/utils';
import { useEditorFeature, useEditorOptionalComponents } from '../../host/BlockEditorRootContext';
import { useEditorI18n } from '../../i18n/useEditorI18n';
import { useBlockEditorSession, useResolvedEntityNames } from '../../session';
import { useBlockEditorComposer } from '../composer/BlockEditorComposerContext';
import { BlockEditorOutline } from './BlockEditorOutline';

export type BlockEditorSidebarTab = 'properties' | 'outline' | 'activity' | 'proofread';

export interface BlockEditorSidebarProps {
  /** Tab shown first. A tab whose panel the host does not inject falls back to `properties`. */
  defaultTab?: BlockEditorSidebarTab;
}

export function BlockEditorSidebar({ defaultTab = 'properties' }: BlockEditorSidebarProps) {
  const { t, i18n } = useEditorI18n();
  const { entity, assignChannel } = useBlockEditorSession();
  const enableChannels = useEditorFeature('enableChannels');
  const { ChannelSelector, SidebarProperties, ActivityPanel, ProofreadPanel } = useEditorOptionalComponents();
  const { sidebarTab, openSidebarTab } = useBlockEditorComposer();
  const tabs: Array<{ id: BlockEditorSidebarTab; Icon: LucideIcon }> = [
    { id: 'properties', Icon: Settings },
    { id: 'outline', Icon: ListTree },
  ];
  if (ActivityPanel) tabs.push({ id: 'activity', Icon: Activity });
  if (ProofreadPanel) tabs.push({ id: 'proofread', Icon: SpellCheck2 });
  const requestedTab = sidebarTab ?? defaultTab;
  const activeTab = tabs.some(({ id }) => id === requestedTab) ? requestedTab : 'properties';
  const dateLocale = i18n.language;
  const names = useResolvedEntityNames(entity);
  // Host slots take plain strings, so they get the resolved names.
  const activityEntity = useMemo(
    () => (entity ? { ...entity, ...names } : null),
    [entity, names],
  );

  if (!entity || !activityEntity) return null;

  const formatDay = (iso: string | undefined) =>
    iso
      ? new Date(iso).toLocaleDateString(dateLocale, {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      : t('sidebar.unknown');

  return (
    <div className="@container/editor-sidebar flex h-full min-w-0 flex-col overflow-hidden border-s border-border bg-muted/30">
      <Tabs value={activeTab} onValueChange={openSidebarTab} className="flex h-full min-w-0 flex-col">
        <div className="shrink-0 border-b border-border bg-background/50 backdrop-blur-sm">
          <TabsList className="h-11 w-full min-w-0 justify-start overflow-hidden bg-transparent px-2">
            {tabs.map(({ id, Icon }) => (
              <TabsTrigger
                key={id}
                value={id}
                aria-label={t(`sidebar.${id}`)}
                title={t(`sidebar.${id}`)}
                className="min-w-0 gap-2 data-[selected]:bg-muted"
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span
                  className={cn(
                    'hidden truncate',
                    // Four labels do not fit the usual width; the open tab keeps its own.
                    tabs.length > 3 && id !== activeTab
                      ? '@[34rem]/editor-sidebar:inline'
                      : '@[16rem]/editor-sidebar:inline',
                  )}
                >
                  {t(`sidebar.${id}`)}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <TabsContent
          value="properties"
          className="m-0 flex-1 overflow-hidden not-data-[selected]:hidden not-data-[selected]:flex-none"
        >
          <ScrollArea className="h-full min-w-0" contentClassName="min-w-0">
            <div className="min-w-0 space-y-3 p-4">
              {enableChannels && ChannelSelector ? (
                <Card className="border-border/50 bg-card/50 p-3">
                  <div className="flex items-start gap-2">
                    <Radio className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <div className="flex-1">
                      <div className="mb-1.5 text-xs font-medium text-muted-foreground">
                        {t('sidebar.channel')}
                      </div>
                      <ChannelSelector
                        currentChannelId={entity.channelId}
                        currentChannelName={names.channelName}
                        assignChannel={assignChannel}
                      />
                    </div>
                  </div>
                </Card>
              ) : null}

              {SidebarProperties ? <SidebarProperties entityId={entity.id} /> : null}

              <Card className="border-border/50 bg-card/50 p-3">
                <div className="space-y-3">
                  <div className="mb-2 text-xs font-medium text-muted-foreground">
                    {t('sidebar.timeline')}
                  </div>
                  <div className="space-y-2.5">
                    <div className="flex items-start gap-2">
                      <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <div className="min-w-0 flex-1">
                        <div className="mb-0.5 text-xs text-muted-foreground">
                          {t('sidebar.created')}
                        </div>
                        <div className="text-sm font-medium text-foreground">
                          {formatDay(entity.createdAt)}
                        </div>
                        <div className="mt-0.5 text-xs text-muted-foreground">
                          {t('sidebar.by', { name: names.authorName || t('sidebar.unknown') })}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <div className="min-w-0 flex-1">
                        <div className="mb-0.5 text-xs text-muted-foreground">
                          {t('sidebar.lastModified')}
                        </div>
                        {/* No "by" line: the document does not record who last changed it
                            (the lock holder is not the last editor). */}
                        <div className="text-sm font-medium text-foreground">
                          {formatDay(entity.updatedAt)}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </ScrollArea>
        </TabsContent>

        <TabsContent
          value="outline"
          className="m-0 flex-1 overflow-hidden not-data-[selected]:hidden not-data-[selected]:flex-none"
        >
          <ScrollArea className="h-full min-w-0" contentClassName="min-w-0">
            <BlockEditorOutline className="p-2" />
          </ScrollArea>
        </TabsContent>

        {ActivityPanel ? (
          <TabsContent
            value="activity"
            className="m-0 flex flex-1 flex-col overflow-hidden not-data-[selected]:hidden not-data-[selected]:flex-none"
          >
            <ActivityPanel entity={activityEntity} />
          </TabsContent>
        ) : null}

        {ProofreadPanel ? (
          // Stays mounted: the findings and their marks outlive a visit to another tab.
          <TabsContent
            value="proofread"
            keepMounted
            className="m-0 flex-1 overflow-hidden not-data-[selected]:hidden not-data-[selected]:flex-none"
          >
            <ScrollArea className="h-full min-w-0" contentClassName="min-w-0">
              <ProofreadPanel key={entity.id} entityId={entity.id} />
            </ScrollArea>
          </TabsContent>
        ) : null}
      </Tabs>
    </div>
  );
}
