import { useState } from 'react';
import { CloudUpload, Home, MessageSquare, Pause, Phone, PhoneOff, WifiOff } from 'lucide-react';
import { ProgressRing } from '@publikit/ui';
import {
  ActivityActionButton,
  ActivityAvatar,
  DynamicBarCapsule,
  ElapsedTime,
  ToneDot,
  ToneIcon,
  dynamicBarTriggerClassName,
  type DynamicBarTone,
} from '@publikit/dynamicbar';
import type { LiveActivityTone } from '@publikit/live-activity';
import { defineDemo, placeholderImage } from '../../kit';
import { TONES, minutesAgo } from './sample';

const ACTIVITY_TONES: readonly LiveActivityTone[] = ['primary', 'success', 'live', 'warning'];
const noop = () => undefined;

/** The strip a host gives the capsule: the capsule sizes itself from the strip height. */
function Strip({ children }: { children: React.ReactNode }) {
  return <div className="flex h-9 min-w-0 max-w-full items-center justify-center">{children}</div>;
}

function SectionLabel({ tone }: { tone: DynamicBarTone }) {
  return (
    <button type="button" className={dynamicBarTriggerClassName}>
      <Home aria-hidden className="h-3.5 w-3.5" />
      <span className="text-xs font-semibold">{tone}</span>
    </button>
  );
}

function Tones() {
  return (
    <div className="grid grid-cols-2 gap-6 sm:grid-cols-5">
      {TONES.map((tone) => (
        <Strip key={tone}>
          <DynamicBarCapsule tone={tone} label={`Dynamic bar, ${tone}`}>
            <SectionLabel tone={tone} />
          </DynamicBarCapsule>
        </Strip>
      ))}
    </div>
  );
}

function FocusAndDensity() {
  return (
    <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
      <Strip>
        <DynamicBarCapsule tone="brand">
          <button type="button" className={dynamicBarTriggerClassName}>
            <span className="text-xs font-semibold">Focused</span>
          </button>
        </DynamicBarCapsule>
      </Strip>
      <Strip>
        <DynamicBarCapsule tone="brand" focused={false}>
          <button type="button" className={dynamicBarTriggerClassName}>
            <span className="text-xs font-semibold">Unfocused</span>
          </button>
        </DynamicBarCapsule>
      </Strip>
      <Strip>
        <DynamicBarCapsule tone="brand" density="compact">
          <button type="button" className={dynamicBarTriggerClassName}>
            <span className="text-xs font-semibold">Compact</span>
          </button>
        </DynamicBarCapsule>
      </Strip>
      <Strip>
        <DynamicBarCapsule tone="brand" density="compact" label="Open the activity panel" className="min-w-10">
          <button type="button" aria-label="Open the activity panel" className={dynamicBarTriggerClassName}>
            <span aria-hidden className="block h-4 w-4" />
          </button>
        </DynamicBarCapsule>
      </Strip>
    </div>
  );
}

function Contents() {
  const [since] = useState(() => minutesAgo(12));
  return (
    <div className="flex w-full min-w-0 flex-col items-center gap-5 [contain:inline-size]">
      <Strip>
        <DynamicBarCapsule tone="success" label="Call in progress">
          <button type="button" className={dynamicBarTriggerClassName}>
            <ToneDot tone="success" />
            <ActivityAvatar src={placeholderImage(64, 64, 'WP', 150)} />
            <span className="max-w-48 truncate text-xs font-semibold">Weekly planning</span>
            <ElapsedTime since={since} />
          </button>
          <ActivityActionButton action={{ id: 'mute', label: 'Hold', icon: Pause, onSelect: noop }} />
          <ActivityActionButton
            action={{ id: 'leave', label: 'Leave call', icon: PhoneOff, onSelect: noop, destructive: true }}
          />
        </DynamicBarCapsule>
      </Strip>
      <Strip>
        <DynamicBarCapsule tone="primary" label="Upload in progress">
          <button type="button" className={dynamicBarTriggerClassName}>
            <ToneDot tone="primary" />
            <ToneIcon icon={CloudUpload} tone="primary" />
            <span className="max-w-48 truncate text-xs font-semibold">Uploading 3 files</span>
            <ProgressRing value={62} label="Uploading 3 files" classNames={{ track: 'stroke-foreground/15' }} />
            <span className="rounded-full bg-foreground/10 px-1.5 font-mono text-[10px] tabular-nums text-foreground/80">
              +2
            </span>
          </button>
        </DynamicBarCapsule>
      </Strip>
      <Strip>
        <DynamicBarCapsule tone="warning" label="Connection status">
          <button type="button" className={dynamicBarTriggerClassName}>
            <ToneDot tone="warning" />
            <WifiOff aria-hidden className="h-3.5 w-3.5 text-warning" />
            <span className="text-xs font-semibold">Offline</span>
          </button>
        </DynamicBarCapsule>
      </Strip>
      <Strip>
        <DynamicBarCapsule tone="primary" label="New message">
          <button type="button" className={dynamicBarTriggerClassName}>
            <ToneIcon icon={MessageSquare} tone="primary" />
            <span className="max-w-40 truncate text-xs font-semibold">Dana Whitfield</span>
            <span className="max-w-56 truncate text-xs text-muted-foreground">
              Can you look at the budget sheet before the review this afternoon?
            </span>
          </button>
        </DynamicBarCapsule>
      </Strip>
    </div>
  );
}

function Parts() {
  const [since] = useState(() => minutesAgo(73));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-6">
        {ACTIVITY_TONES.map((tone) => (
          <span key={tone} className="flex items-center gap-2 text-xs">
            <ToneDot tone={tone} />
            <ToneIcon icon={Phone} tone={tone} />
            {tone}
          </span>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-6 text-xs">
        <span className="flex items-center gap-2">
          <ActivityAvatar src={placeholderImage(64, 64, 'DW', 20)} />
          ActivityAvatar
        </span>
        <span className="flex items-center gap-2">
          <ElapsedTime since={since} />
          ElapsedTime
        </span>
        <span className="flex items-center gap-2">
          <ActivityActionButton action={{ id: 'accept', label: 'Accept', icon: Phone, onSelect: noop }} />
          <ActivityActionButton
            action={{ id: 'decline', label: 'Decline', icon: PhoneOff, onSelect: noop, destructive: true }}
          />
          ActivityActionButton
        </span>
      </div>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/dynamicbar',
  title: 'Dynamic Bar Capsule',
  description:
    'The glass pill with an orbiting border and a halo. It is chrome only: the host renders the label inside it from the small parts.',
  covers: ['DynamicBarCapsule', 'ToneDot', 'ToneIcon', 'ElapsedTime', 'ActivityAvatar', 'ActivityActionButton'],
  stories: [
    { name: 'Tones', description: '`brand` is the idle tone; the other four follow the live activity.', render: Tones },
    {
      name: 'Focus and density',
      description: 'Unfocused dims the capsule and stops the orbit. `compact` is the header variant; the last one is its empty idle pill.',
      render: FocusAndDensity,
    },
    {
      name: 'Contents',
      description: 'An ongoing call with inline actions, an upload with more activities behind it, offline, and a peek.',
      render: Contents,
    },
    { name: 'Parts', render: Parts },
  ],
});
