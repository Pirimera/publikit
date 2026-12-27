import { useState } from 'react';
import {
  DynamicBarPanel,
  DynamicBarPanelChrome,
  dynamicBarPanelPopupClassName,
  type DynamicBarTone,
} from '@publikit/dynamicbar';
import type { LiveActivity, LiveCountdown } from '@publikit/live-activity';
import { defineDemo, usePreviewEnv } from '../../kit';
import {
  PANEL_LABELS,
  RECENT_PAGES,
  TONES,
  broadcastActivity,
  callActivity,
  incomingCallActivity,
  nextMeeting,
  uploadActivity,
} from './sample';

const noop = () => undefined;

interface PanelBoxProps {
  tone: DynamicBarTone;
  activities?: readonly LiveActivity[];
  countdown?: LiveCountdown | null;
  recent?: boolean;
}

/** The panel in the surface a host gives its popup, laid out in the page instead of a popover. */
function PanelBox({ tone, activities = [], countdown = null, recent = true }: PanelBoxProps) {
  const { locale } = usePreviewEnv();
  const [path, setPath] = useState('/home');
  return (
    <div className={dynamicBarPanelPopupClassName('[contain:inline-size]')}>
      <DynamicBarPanelChrome tone={tone}>
        <DynamicBarPanel
          locale={locale}
          labels={PANEL_LABELS}
          activities={activities}
          countdown={countdown}
          recentPages={recent ? RECENT_PAGES : []}
          currentPath={path}
          onNavigate={setPath}
          onClose={noop}
        />
      </DynamicBarPanelChrome>
    </div>
  );
}

function Idle() {
  return <PanelBox tone="brand" />;
}

function WithActivities() {
  const [activities] = useState(() => [callActivity(), broadcastActivity(), uploadActivity()]);
  const [countdown] = useState(() => nextMeeting());
  return <PanelBox tone="success" activities={activities} countdown={countdown} />;
}

function FocusMode() {
  const [activities] = useState(() => [incomingCallActivity()]);
  const [countdown] = useState(() => nextMeeting());
  return <PanelBox tone="success" activities={activities} countdown={countdown} />;
}

function NoRecentPages() {
  return <PanelBox tone="brand" recent={false} />;
}

function Tones() {
  const [activities] = useState(() => [uploadActivity()]);
  return (
    <div className="flex flex-wrap items-start gap-6">
      {TONES.map((tone) => (
        <PanelBox key={tone} tone={tone} activities={tone === 'brand' ? [] : activities} recent={false} />
      ))}
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/dynamicbar',
  title: 'Dynamic Bar Panel',
  description:
    'The expanded bar: live activities, the next event and a filterable list of recent pages. `DynamicBarPanelChrome` gives it the capsule halo, orbiting border and glass.',
  covers: ['DynamicBarPanel', 'DynamicBarPanelChrome', 'DynamicBarPanelHalo'],
  stories: [
    { name: 'Idle', description: 'Recent pages only; the current page is left out. Type to filter, Enter opens the first match.', onDemand: true, render: Idle },
    { name: 'With activities', description: 'A call with an action, a broadcast, an upload with progress, and the next event.', onDemand: true, render: WithActivities },
    {
      name: 'Focus mode',
      description: 'An activity with `expandPanel` (an incoming call) hides the next event and the recent pages.',
      render: FocusMode,
    },
    { name: 'No recent pages', onDemand: true, render: NoRecentPages },
    { name: 'Tones', description: 'Orbit border, surface and halo per tone.', onDemand: true, render: Tones },
  ],
});
