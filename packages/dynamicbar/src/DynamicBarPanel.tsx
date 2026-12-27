import { useMemo, useState } from 'react';
import { CalendarClock, CornerDownLeft, Search } from 'lucide-react';
import { Input, ScrollArea } from '@publikit/ui';
import { cn } from '@publikit/utils';
import type { LiveActivity, LiveCountdown } from '@publikit/live-activity';
import type { DynamicBarIcon } from './icons';
import { ActivityAvatar, ElapsedTime, ToneDot, ToneIcon } from './parts';
import { displayProgress, useLocalTimeReady, validInstant } from './display';
import { DEFAULT_DYNAMIC_BAR_PANEL_LABELS, type DynamicBarPanelLabels } from './labels';

export interface DynamicBarRecentPage {
  id: string;
  path: string;
  label: string;
  icon: DynamicBarIcon;
}


export interface DynamicBarPanelProps {
  locale: string;
  labels?: Partial<DynamicBarPanelLabels>;
  activities: readonly LiveActivity[];
  countdown: LiveCountdown | null;
  /** Already resolved (label + icon); host maps routes / i18n. */
  recentPages: readonly DynamicBarRecentPage[];
  currentPath: string;
  onNavigate: (path: string) => void;
  onClose: () => void;
}

function SectionHeading({ children }: { children: string }) {
  return (
    <p className="px-2 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
      {children}
    </p>
  );
}

function ActivityRow({
  activity,
  locale,
  onClose,
}: {
  activity: LiveActivity;
  locale: string;
  onClose: () => void;
}) {
  const open = activity.onOpen;
  const progress = displayProgress(activity.progress);
  const body = (
    <>
      <span className="block truncate text-xs font-semibold">{activity.title}</span>
      {activity.detail && <span className="block truncate text-[11px] text-muted-foreground">{activity.detail}</span>}
      {progress !== undefined && (
        <>
          <span aria-hidden className="mt-1.5 block h-1 overflow-hidden rounded-full bg-foreground/10">
            <span
              className="block h-full rounded-full bg-linear-to-r from-primary to-secondary transition-[width] duration-300 motion-reduce:transition-none"
              style={{ width: `${progress}%` }}
            />
          </span>
          <span className="sr-only">{`${Math.round(progress)}%`}</span>
        </>
      )}
    </>
  );
  return (
    <li className="flex flex-wrap items-center gap-2.5 rounded-xl bg-foreground/[0.04] px-2.5 py-2">
      <ToneDot tone={activity.tone} />
      {activity.avatarUrl ? <ActivityAvatar src={activity.avatarUrl} /> : <ToneIcon icon={activity.icon} tone={activity.tone} />}
      {open ? (
        <button
          type="button"
          onClick={() => {
            open();
            onClose();
          }}
          className="min-h-6 min-w-0 flex-[1_1_7rem] text-start focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          {body}
        </button>
      ) : (
        <div className="min-w-0 flex-[1_1_7rem]">{body}</div>
      )}
      {activity.since !== undefined && validInstant(activity.since) && <ElapsedTime since={activity.since} locale={locale} />}
      {activity.actions?.map((action) => {
        const Icon = action.icon;
        return (
          <button
            key={action.id}
            type="button"
            onClick={() => {
              action.onSelect();
              onClose();
            }}
            className={cn(
              'flex min-h-6 min-w-0 max-w-full items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring',
              action.destructive
                ? 'bg-destructive text-destructive-foreground hover:bg-destructive/85'
                : 'bg-foreground/10 hover:bg-foreground/20',
            )}
          >
            <Icon aria-hidden className="h-3 w-3 shrink-0" />
            <span className="min-w-0 wrap-anywhere">{action.label}</span>
          </button>
        );
      })}
    </li>
  );
}

/**
 * Expanded Dynamic Bar: live activities, next countdown, and a filterable
 * recent-pages list. Activities with `expandPanel` put the panel in focus mode
 * (incoming call): hide recents so attention stays on the action.
 */
export function DynamicBarPanel({
  locale,
  labels: labelsProp,
  activities,
  countdown,
  recentPages,
  currentPath,
  onNavigate,
  onClose,
}: DynamicBarPanelProps) {
  const labels = { ...DEFAULT_DYNAMIC_BAR_PANEL_LABELS, ...labelsProp };
  const [query, setQuery] = useState('');
  const focusMode = activities.some((activity) => activity.expandPanel);

  const pages = useMemo(() => {
    if (focusMode) return [];
    const needle = query.trim().toLocaleLowerCase(locale);
    return recentPages
      .filter((page) => page.path !== currentPath)
      .filter((page) => !needle || page.label.toLocaleLowerCase(locale).includes(needle));
  }, [currentPath, focusMode, locale, query, recentPages]);

  const go = (path: string) => {
    onNavigate(path);
    onClose();
  };

  const localTimeReady = useLocalTimeReady();
  const countdownTime = localTimeReady && !focusMode && countdown && validInstant(countdown.startsAt)
    ? new Intl.DateTimeFormat(locale, { weekday: 'short', hour: '2-digit', minute: '2-digit' }).format(
        new Date(countdown.startsAt),
      )
    : null;

  return (
    <ScrollArea
      fade={false}
      viewportClassName="max-h-[var(--dynamicbar-body-height,70dvh)]"
      contentClassName="flex flex-col gap-1 p-0.5"
    >
      {activities.length > 0 && (
        <section>
          <SectionHeading>{labels.now}</SectionHeading>
          <ul className="flex flex-col gap-1">
            {activities.map((activity) => (
              <ActivityRow key={activity.id} activity={activity} locale={locale} onClose={onClose} />
            ))}
          </ul>
        </section>
      )}

      {!focusMode && countdown && countdownTime && (
        <section>
          <SectionHeading>{labels.next}</SectionHeading>
          <button
            type="button"
            disabled={!countdown.onOpen}
            onClick={() => {
              countdown.onOpen?.();
              onClose();
            }}
            className="flex w-full items-center gap-2.5 rounded-xl bg-primary/10 px-2.5 py-2 text-start transition-colors hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-default"
          >
            <CalendarClock aria-hidden className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span className="min-w-0 flex-1 truncate text-xs font-semibold">{countdown.title}</span>
            <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">{countdownTime}</span>
          </button>
        </section>
      )}

      {!focusMode && (
        <section>
          <SectionHeading>{labels.recent}</SectionHeading>
          <div className="relative px-1 pb-1">
            <Search aria-hidden className="pointer-events-none absolute start-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.nativeEvent.isComposing && event.keyCode !== 229 && pages[0]) {
                  event.preventDefault();
                  go(pages[0].path);
                }
              }}
              placeholder={labels.filter}
              aria-label={labels.filter}
              className="h-8 rounded-full border-border bg-foreground/[0.04] ps-8 text-xs focus-visible:border-foreground/30 focus-visible:ring-0 focus-visible:ring-offset-0"
            />
          </div>
          {pages.length === 0 ? (
            <p role="status" className="px-2 py-3 text-center text-xs text-muted-foreground">{labels.empty}</p>
          ) : (
            <ul className="flex flex-col gap-0.5 px-1">
              {pages.map((page, index) => {
                const Icon = page.icon;
                return (
                  <li key={page.id}>
                    <button
                      type="button"
                      onClick={() => go(page.path)}
                      className="group/page flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-start text-xs transition-colors hover:bg-foreground/[0.06] focus-visible:bg-foreground/10 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-linear-to-br from-primary/30 to-secondary/20 ring-1 ring-foreground/10">
                        <Icon aria-hidden className="h-3 w-3" />
                      </span>
                      <span className="min-w-0 flex-1 truncate font-medium">{page.label}</span>
                      {index === 0 && query.trim() && (
                        <CornerDownLeft aria-hidden className="h-3 w-3 shrink-0 text-muted-foreground" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </ScrollArea>
  );
}
