import { useEffect, useMemo, type ReactNode, type RefObject } from 'react';
import { WifiOff } from 'lucide-react';
import { AnimatedWidth, Popover, PopoverContent, PopoverTrigger, ProgressRing } from '@publikit/ui';
import { cn } from '@publikit/utils';
import type { LiveActivity, LiveActivityPeek, LiveCountdown } from '@publikit/live-activity';
import { displayProgress } from './display';
import { dynamicBarTriggerClassName } from './DynamicBarCapsule';
import { DynamicBarPanel, type DynamicBarRecentPage } from './DynamicBarPanel';
import { DynamicBarPanelChrome } from './DynamicBarPanelChrome';
import type { DynamicBarIcon } from './icons';
import {
  DEFAULT_DYNAMIC_BAR_CAPSULE_CONTENT_LABELS,
  type DynamicBarCapsuleContentLabels,
  type DynamicBarPanelLabels,
} from './labels';
import { ActivityActionButton, ActivityAvatar, ElapsedTime, ToneDot, ToneIcon } from './parts';
import { useDynamicBarPanelMorph } from './panelMorph';
import { dynamicBarPanelPopupClassName, type DynamicBarTone } from './tones';
import { dynamicBarViewKey, type DynamicBarView } from './view';

/** Inline actions shown next to the activity label; the rest live in the panel. */
const MAX_INLINE_ACTIONS = 2;

/** The idle label: the host's current section (route, page, app…). */
export interface DynamicBarSection {
  /** Stable key; a change replays the label enter animation. */
  key: string;
  icon: DynamicBarIcon;
  label: string;
}

export interface DynamicBarCapsuleContentProps {
  /** What the capsule shows, from `resolveDynamicBarView`. */
  view: DynamicBarView;
  /** Tone of the panel surface, usually `dynamicBarViewTone(view)`. */
  tone: DynamicBarTone;
  /** Idle label, shown when `view.kind` is `section`. */
  section: DynamicBarSection;
  /** The `DynamicBarCapsule` element; the panel is anchored to it. */
  capsuleRef: RefObject<HTMLDivElement | null>;
  /** Whether the panel is open. */
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locale: string;
  activities: readonly LiveActivity[];
  countdown: LiveCountdown | null;
  /** Already resolved (label + icon); the host maps routes and copy. */
  recentPages: readonly DynamicBarRecentPage[];
  currentPath: string;
  /** Opens a recent page. */
  onNavigate: (path: string) => void;
  /** Called after a peek is clicked (its `onOpen` runs first). */
  onDismissPeek: (id: string) => void;
  /** Pause the active peek timer (hover / focus). */
  onPausePeek?: () => void;
  /** Resume the active peek timer after pause. */
  onResumePeek?: () => void;
  /**
   * Header variant: tighter label widths, an empty idle pill and a panel aligned to the end.
   * Match the `DynamicBarCapsule` density.
   * @default 'default'
   */
  density?: 'default' | 'compact';
  labels?: Partial<DynamicBarCapsuleContentLabels>;
  panelLabels?: Partial<DynamicBarPanelLabels>;
  /** Chrome before the morphing label, e.g. back / forward buttons. */
  leading?: ReactNode;
  /** Chrome after the morphing label, e.g. a reload button. */
  trailing?: ReactNode;
  /** Rendered last, e.g. a route progress shimmer under the capsule. */
  footer?: ReactNode;
}

/**
 * The inside of a `DynamicBarCapsule`: the morphing label (peek, offline, activity or section),
 * inline activity actions, and the expandable `DynamicBarPanel` in a popover anchored to the capsule.
 * When open, the capsule itself grows into the panel: same halo, orbit border and glass,
 * springing out from the capsule rect (Dynamic Island replace, not stack).
 */
export function DynamicBarCapsuleContent({
  view,
  tone,
  section,
  capsuleRef,
  open,
  onOpenChange,
  locale,
  activities,
  countdown,
  recentPages,
  currentPath,
  onNavigate,
  onDismissPeek,
  onPausePeek,
  onResumePeek,
  density = 'default',
  labels,
  panelLabels,
  leading,
  trailing,
  footer,
}: DynamicBarCapsuleContentProps) {
  const copy = { ...DEFAULT_DYNAMIC_BAR_CAPSULE_CONTENT_LABELS, ...labels };
  const compact = density === 'compact';
  const align = compact ? 'end' : 'center';
  const capsuleAnchor = useMemo(
    () => ({
      getBoundingClientRect: () => {
        const rect = capsuleRef.current?.getBoundingClientRect();
        return rect ? new DOMRect(rect.x, rect.y, rect.width, 0) : new DOMRect();
      },
    }),
    [capsuleRef],
  );
  const panelMorphRef = useDynamicBarPanelMorph(capsuleRef, align);
  const titleMax = compact ? 'max-w-[7rem]' : 'max-w-[12rem]';
  const sectionMax = compact ? 'max-w-[7rem]' : 'max-w-[14rem]';
  // An open panel covers the trigger. Don't consume an announcement unseen.
  const heldPeek = open && view.kind === 'peek' ? view.peek.id : undefined;
  useEffect(() => {
    if (heldPeek === undefined || !onPausePeek || !onResumePeek) return;
    onPausePeek();
    return () => onResumePeek();
  }, [heldPeek, onPausePeek, onResumePeek]);

  const SectionIcon = section.icon;
  const progress = view.kind === 'activity' ? displayProgress(view.activity.progress) : undefined;

  return (
    <>
      {leading}
      <Popover open={open} onOpenChange={onOpenChange}>
        <div
          inert={open}
          className={cn(
            'flex h-full min-w-0 items-center gap-1 transition-opacity',
            open ? 'opacity-0 duration-100' : 'delay-200 duration-200',
          )}
        >
          <AnimatedWidth constrainContent className="h-full min-w-0" contentClassName="flex h-full items-center">
            <div
              key={dynamicBarViewKey(view, section.key)}
              className="flex h-full min-w-0 animate-dynamicbar-label items-center motion-reduce:animate-none"
            >
              {view.kind === 'peek' ? (
                <PeekTrigger
                  peek={view.peek}
                  titleMax={compact ? 'max-w-[6rem]' : 'max-w-[10rem]'}
                  bodyMax={compact ? 'max-w-[7rem]' : 'max-w-[14rem]'}
                  onDismiss={onDismissPeek}
                  onPause={onPausePeek}
                  onResume={onResumePeek}
                />
              ) : (
                <PopoverTrigger
                  render={
                    <button
                      type="button"
                      data-dynamicbar-trigger=""
                      aria-expanded={open}
                      className={cn(
                        dynamicBarTriggerClassName,
                        compact && view.kind === 'section' && 'gap-0 px-1',
                      )}
                    >
                      {view.kind === 'offline' && (
                        <>
                          <ToneDot tone="warning" />
                          <WifiOff aria-hidden className="h-3.5 w-3.5 text-warning" />
                          <span className="truncate text-xs font-semibold">{copy.offline}</span>
                        </>
                      )}
                      {view.kind === 'activity' && (
                        <>
                          <ToneDot tone={view.activity.tone} />
                          {view.activity.avatarUrl ? (
                            <ActivityAvatar src={view.activity.avatarUrl} />
                          ) : (
                            <ToneIcon icon={view.activity.icon} tone={view.activity.tone} />
                          )}
                          <span className={cn(titleMax, 'truncate text-xs font-semibold')}>
                            {view.activity.title}
                          </span>
                          {view.activity.since !== undefined && (
                            <ElapsedTime since={view.activity.since} locale={locale} />
                          )}
                          {progress !== undefined && (
                            <>
                              <span aria-hidden className="flex shrink-0">
                                <ProgressRing
                                  value={progress}
                                  label={view.activity.title}
                                  classNames={{ track: 'stroke-foreground/15' }}
                                />
                              </span>
                              <span className="sr-only">{`${Math.round(progress)}%`}</span>
                            </>
                          )}
                          {view.more > 0 && (
                            <span className="rounded-full bg-foreground/10 px-1.5 font-mono text-[10px] tabular-nums text-foreground/80">
                              +{view.more}
                            </span>
                          )}
                        </>
                      )}
                      {view.kind === 'section' &&
                        (compact ? (
                          // Empty compact idle — orbit chrome only; the capsule min-width keeps a pill.
                          <span aria-hidden className="block h-4 w-4" />
                        ) : (
                          <>
                            <span
                              aria-hidden
                              className="flex h-[1.125rem] w-[1.125rem] shrink-0 items-center justify-center rounded-full bg-linear-to-br from-primary/40 to-secondary/30 ring-1 ring-foreground/15 shadow-[0_0_10px_hsl(var(--primary)/0.45)]"
                            >
                              <SectionIcon className="h-2.5 w-2.5 text-foreground" />
                            </span>
                            <span
                              className={cn(
                                sectionMax,
                                'truncate bg-linear-to-r from-foreground via-foreground to-foreground/60 bg-clip-text text-xs font-semibold tracking-wide text-transparent',
                              )}
                            >
                              {section.label}
                            </span>
                          </>
                        ))}
                      <span className="sr-only">
                        {view.kind === 'section' && compact ? copy.openPanel : ` — ${copy.openPanel}`}
                      </span>
                    </button>
                  }
                />
              )}
            </div>
          </AnimatedWidth>
          {view.kind === 'activity' &&
            view.activity.actions
              ?.slice(0, MAX_INLINE_ACTIONS)
              .map((action) => <ActivityActionButton key={action.id} action={action} />)}
        </div>
        <PopoverContent
          ref={panelMorphRef}
          anchor={capsuleAnchor}
          side="bottom"
          align={align}
          sideOffset={0}
          collisionPadding={8}
          finalFocus={() => capsuleRef.current?.querySelector<HTMLButtonElement>('button[data-dynamicbar-trigger]') ?? null}
          aria-label={copy.openPanel}
          className={dynamicBarPanelPopupClassName()}
        >
          <DynamicBarPanelChrome tone={tone}>
            <DynamicBarPanel
              locale={locale}
              labels={panelLabels}
              activities={activities}
              countdown={countdown}
              recentPages={recentPages}
              currentPath={currentPath}
              onNavigate={onNavigate}
              onClose={() => onOpenChange(false)}
            />
          </DynamicBarPanelChrome>
        </PopoverContent>
      </Popover>
      {trailing}
      {footer}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {!open && view.kind === 'peek' ? [view.peek.title, view.peek.body].filter(Boolean).join(' — ') : ''}
      </div>
    </>
  );
}

function PeekTrigger({
  peek,
  titleMax,
  bodyMax,
  onDismiss,
  onPause,
  onResume,
}: {
  peek: LiveActivityPeek;
  titleMax: string;
  bodyMax: string;
  onDismiss: (id: string) => void;
  onPause?: () => void;
  onResume?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        try {
          peek.onOpen?.();
        } finally {
          onDismiss(peek.id);
        }
      }}
      data-dynamicbar-trigger=""
      onMouseEnter={onPause}
      onMouseLeave={onResume}
      onFocus={onPause}
      onBlur={onResume}
      className={dynamicBarTriggerClassName}
    >
      {peek.avatarUrl ? <ActivityAvatar src={peek.avatarUrl} /> : <ToneIcon icon={peek.icon} tone={peek.tone} />}
      <span className={cn(titleMax, 'truncate text-xs font-semibold')}>{peek.title}</span>
      {peek.body && <span className={cn(bodyMax, 'truncate text-xs text-muted-foreground')}>{peek.body}</span>}
    </button>
  );
}
