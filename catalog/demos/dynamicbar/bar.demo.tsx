import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Home, MessageSquare, RotateCw, type LucideIcon } from 'lucide-react';
import { Button } from '@publikit/ui';
import {
  DynamicBarCapsule,
  DynamicBarCapsuleContent,
  dynamicBarViewTone,
  resolveDynamicBarView,
  type DynamicBarSection,
} from '@publikit/dynamicbar';
import type { LiveActivity, LiveActivityPeek } from '@publikit/live-activity';
import { defineDemo, usePreviewEnv } from '../../kit';
import { PANEL_LABELS, RECENT_PAGES, callActivity, incomingCallActivity, nextMeeting, uploadActivity } from './sample';

type Scenario = 'idle' | 'upload' | 'call' | 'incoming' | 'offline' | 'peek';
const SCENARIOS: readonly Scenario[] = ['idle', 'upload', 'call', 'incoming', 'offline', 'peek'];

const HOME: DynamicBarSection = { key: 'home', icon: Home, label: 'Home' };

const PEEK: LiveActivityPeek = {
  id: 'message',
  tone: 'primary',
  icon: MessageSquare,
  title: 'Dana Whitfield',
  body: 'Can you look at the budget sheet?',
};

function scenarioActivities(scenario: Scenario): LiveActivity[] {
  switch (scenario) {
    case 'upload':
      return [uploadActivity()];
    case 'call':
      return [callActivity(), uploadActivity()];
    case 'incoming':
      return [incomingCallActivity()];
    default:
      return [];
  }
}

function ChromeButton({ icon: Icon, label, onClick }: { icon: LucideIcon; label: string; onClick?: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground hover:bg-white/10 hover:text-foreground"
    >
      <Icon aria-hidden className="h-3.5 w-3.5 rtl:rotate-180" />
    </button>
  );
}

interface BarProps {
  density?: 'default' | 'compact';
  initial?: Scenario;
  withChrome?: boolean;
  /** Force a light surface so theme-safe overlays can be checked. */
  lightSurface?: boolean;
}

/** Capsule, label and panel wired the way a host does it; the buttons switch what is going on. */
function Bar({ density = 'default', initial = 'call', withChrome = false, lightSurface = false }: BarProps) {
  const { locale } = usePreviewEnv();
  const capsuleRef = useRef<HTMLDivElement>(null);
  const [scenario, setScenario] = useState<Scenario>(initial);
  const [open, setOpen] = useState(false);
  const [path, setPath] = useState('/home');
  const [pauses, setPauses] = useState(0);
  const pause = useCallback(() => setPauses((depth) => depth + 1), []);
  const resume = useCallback(() => setPauses((depth) => Math.max(0, depth - 1)), []);
  const activities = useMemo(() => scenarioActivities(scenario), [scenario]);
  const [countdown] = useState(() => nextMeeting());

  const view = resolveDynamicBarView(scenario === 'peek' ? PEEK : null, scenario !== 'offline', activities);
  const tone = dynamicBarViewTone(view);
  const compact = density === 'compact';

  const choose = (next: Scenario) => {
    // The scenario controls can sit a full viewport below the bar on short screens.
    if (next === 'incoming') capsuleRef.current?.scrollIntoView({ block: 'center', behavior: 'instant' });
    setScenario(next);
    setOpen(next === 'incoming');
    setPauses(0);
  };

  let chrome: { leading?: ReactNode; trailing?: ReactNode } = {};
  if (withChrome) {
    chrome = {
      leading: (
        <div className="flex shrink-0 items-center rounded-full bg-foreground/[0.05] p-px">
          <ChromeButton icon={ArrowLeft} label="Back" />
          <ChromeButton icon={ArrowRight} label="Forward" />
        </div>
      ),
      trailing: (
        <div className="flex shrink-0 items-center rounded-full bg-foreground/[0.05] p-px">
          <ChromeButton icon={RotateCw} label="Reload" />
        </div>
      ),
    };
  }

  return (
    <div className={`flex h-full w-full min-w-0 flex-col [contain:inline-size] ${lightSurface ? 'bg-background text-foreground' : ''}`}>
      <div
        className={`flex h-9 min-w-0 shrink-0 items-center border-b px-3 ${compact ? 'justify-end' : 'justify-center'} ${
          lightSurface ? 'bg-card' : ''
        }`}
      >
        <DynamicBarCapsule
          tone={tone}
          density={density}
          panelOpen={open}
          label="Dynamic bar"
          capsuleRef={capsuleRef}
          className={compact ? 'min-w-10' : undefined}
        >
          <DynamicBarCapsuleContent
            density={density}
            view={view}
            tone={tone}
            section={HOME}
            capsuleRef={capsuleRef}
            open={open}
            onOpenChange={setOpen}
            locale={locale}
            activities={activities}
            countdown={countdown}
            recentPages={RECENT_PAGES}
            currentPath={path}
            onNavigate={setPath}
            onDismissPeek={() => choose('idle')}
            onPausePeek={pause}
            onResumePeek={resume}
            panelLabels={PANEL_LABELS}
            {...chrome}
          />
        </DynamicBarCapsule>
      </div>
      <div className="flex flex-1 flex-col items-center justify-end gap-3 p-4">
        <p className="text-xs text-muted-foreground">
          Current page: {path}
          {scenario === 'peek' ? ` · peek timer ${pauses > 0 ? 'paused' : 'running'}` : ''}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          {SCENARIOS.map((item) => (
            <Button
              key={item}
              size="sm"
              variant={item === scenario ? 'default' : 'outline'}
              aria-pressed={item === scenario}
              onClick={() => choose(item)}
            >
              {item}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}

function WindowBar() {
  return <Bar />;
}

function Compact() {
  return <Bar density="compact" initial="idle" />;
}

function WithChrome() {
  return <Bar initial="idle" withChrome />;
}

function PeekPause() {
  return <Bar initial="peek" />;
}

function LightThemeSurface() {
  return <Bar initial="upload" lightSurface />;
}

export default defineDemo({
  entry: '@publikit/dynamicbar',
  title: 'Dynamic Bar',
  description:
    'The composed bar: a morphing label inside the capsule (peek, offline, activity or the current section), inline actions, and the panel in a popover anchored to the capsule. The host passes data, copy and navigation.',
  covers: ['DynamicBarCapsuleContent'],
  stories: [
    {
      name: 'Window bar',
      description: 'The buttons switch what is going on; click the capsule to open the panel. An incoming call opens it by itself.',
      height: 520,
      render: WindowBar,
    },
    {
      name: 'Compact',
      description: 'The header variant: tighter labels, an empty idle pill, and the panel aligned to the end.',
      height: 520,
      render: Compact,
    },
    {
      name: 'Leading and trailing chrome',
      description: '`leading` and `trailing` flank the label, e.g. back, forward and reload in a window title bar.',
      height: 520,
      render: WithChrome,
    },
    {
      name: 'Peek hover pause',
      description: 'Hover the peek capsule to pause the timer (status under the bar); leave to resume.',
      height: 420,
      render: PeekPause,
    },
    {
      name: 'Light surface upload',
      description: 'Upload progress and +N overlays use foreground tokens so they stay visible on a light card.',
      height: 420,
      render: LightThemeSurface,
    },
  ],
});
