import { useMemo, useState } from 'react';
import { CloudUpload, MessageSquare, Phone, Radio } from 'lucide-react';
import { Badge, Button, Label, Switch } from '@publikit/ui';
import { Toaster } from '@publikit/ui/toast';
import {
  LIVE_ACTIVITY_PRIORITY,
  LiveActivityProvider,
  useHasLiveActivityPresenter,
  useLiveActivity,
  useLiveActivityPeek,
  useLiveActivityPresenter,
  useLiveCountdown,
  type LiveActivity,
  type LiveCountdown,
} from '@publikit/live-activity';
import { defineDemo, usePreviewEnv } from '../../kit';

/** A publisher: owns one activity and publishes it while switched on. */
function Publisher({ id, label, activity }: { id: string; label: string; activity: LiveActivity }) {
  const [on, setOn] = useState(false);
  useLiveActivity(on ? activity : null);
  return (
    <div className="flex items-center gap-2">
      <Switch id={id} checked={on} onCheckedChange={setOn} />
      <Label htmlFor={id}>{label}</Label>
    </div>
  );
}

function CountdownPublisher() {
  const [on, setOn] = useState(false);
  const [countdown] = useState<LiveCountdown>(() => ({
    id: 'review',
    title: 'Design review',
    startsAt: new Date(Date.now() + 25 * 60_000).toISOString(),
  }));
  useLiveCountdown(on ? countdown : null);
  return (
    <div className="flex items-center gap-2">
      <Switch id="publish-countdown" checked={on} onCheckedChange={setOn} />
      <Label htmlFor="publish-countdown">Next event</Label>
    </div>
  );
}

function PeekButton() {
  const peek = useLiveActivityPeek();
  const hasPresenter = useHasLiveActivityPresenter();
  const [count, setCount] = useState(1);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          peek({
            id: `message-${count}`,
            tone: 'primary',
            icon: MessageSquare,
            title: 'Dana Whitfield',
            body: `Message ${count}: can you look at the budget sheet?`,
          });
          setCount(count + 1);
        }}
      >
        Send a peek
      </Button>
      <span className="text-xs text-muted-foreground">
        {hasPresenter ? 'A presenter is mounted: it shows the peek.' : 'No presenter: the peek becomes a toast.'}
      </span>
    </div>
  );
}

/** A plain presenter: what a dynamic bar reads from the store. */
function Presenter() {
  const { locale } = usePreviewEnv();
  const { activities, peek, countdown, dismissPeek, pausePeek, resumePeek } = useLiveActivityPresenter();
  return (
    <div className="space-y-3 rounded-lg border p-4 text-sm">
      <div>
        <p className="mb-1 text-xs font-semibold text-muted-foreground">Activities, highest priority first</p>
        {activities.length === 0 ? (
          <p className="text-xs text-muted-foreground">None</p>
        ) : (
          <ul className="space-y-1">
            {activities.map((activity) => {
              const Icon = activity.icon;
              return (
                <li key={activity.id} className="flex flex-wrap items-center gap-2">
                  <Icon aria-hidden className="h-4 w-4" />
                  <span className="font-medium">{activity.title}</span>
                  {activity.detail && <span className="text-muted-foreground">{activity.detail}</span>}
                  {activity.progress !== undefined && (
                    <span className="text-muted-foreground">{Math.round(activity.progress)}%</span>
                  )}
                  <Badge>{activity.tone}</Badge>
                  <Badge variant="outline">priority {activity.priority}</Badge>
                  {activity.expandPanel && <Badge variant="outline">expandPanel</Badge>}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <div>
        <p className="mb-1 text-xs font-semibold text-muted-foreground">Peek</p>
        {peek && !activities.some((entry) => entry.expandPanel) ? (
          <div
            key={peek.id}
            className="flex flex-wrap items-center gap-2"
            onMouseEnter={pausePeek}
            onMouseLeave={resumePeek}
            onFocus={pausePeek}
            onBlur={resumePeek}
          >
            <span className="font-medium">{peek.title}</span>
            <span className="text-muted-foreground">{peek.body}</span>
            <Button size="xs" variant="ghost" onClick={() => dismissPeek(peek.id)}>
              Dismiss
            </Button>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">None</p>
        )}
      </div>
      <div>
        <p className="mb-1 text-xs font-semibold text-muted-foreground">Countdown</p>
        {countdown ? (
          <p>
            {countdown.title} ·{' '}
            {new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(
              new Date(countdown.startsAt),
            )}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">None</p>
        )}
      </div>
    </div>
  );
}

function Bus() {
  const [presenter, setPresenter] = useState(true);
  const [activities] = useState<Record<'call' | 'upload' | 'broadcast', LiveActivity>>(() => ({
    call: {
      id: 'call',
      priority: LIVE_ACTIVITY_PRIORITY.critical,
      tone: 'success',
      icon: Phone,
      title: 'Weekly planning',
      detail: '4 participants',
      since: Date.now(),
    },
    upload: {
      id: 'upload',
      priority: LIVE_ACTIVITY_PRIORITY.normal,
      tone: 'primary',
      icon: CloudUpload,
      title: 'Uploading 3 files',
      progress: 62,
    },
    broadcast: {
      id: 'broadcast',
      priority: LIVE_ACTIVITY_PRIORITY.high,
      tone: 'live',
      icon: Radio,
      title: 'Evening bulletin is on air',
    },
  }));

  return (
    <LiveActivityProvider>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Publisher id="publish-upload" label="Upload" activity={activities.upload} />
          <Publisher id="publish-broadcast" label="Broadcast" activity={activities.broadcast} />
          <Publisher id="publish-call" label="Call" activity={activities.call} />
          <CountdownPublisher />
        </div>
        <PeekButton />
        <div className="flex items-center gap-2">
          <Switch id="presenter" checked={presenter} onCheckedChange={setPresenter} />
          <Label htmlFor="presenter">Presenter mounted</Label>
        </div>
        {presenter && <Presenter />}
        <Toaster />
      </div>
    </LiveActivityProvider>
  );
}

function UpdatingUploadStory() {
  const [progress, setProgress] = useState(10);
  const upload = useMemo<LiveActivity>(
    () => ({
      id: 'upload',
      priority: LIVE_ACTIVITY_PRIORITY.normal,
      tone: 'primary',
      icon: CloudUpload,
      title: 'Uploading report.pdf',
      progress,
    }),
    [progress],
  );
  const other = useMemo<LiveActivity>(
    () => ({
      id: 'other',
      priority: LIVE_ACTIVITY_PRIORITY.normal,
      tone: 'primary',
      icon: Radio,
      title: 'Syncing captions',
    }),
    [],
  );

  return (
    <LiveActivityProvider>
      <div className="space-y-4">
        <p className="text-xs text-muted-foreground">
          Both activities share priority. Check that the upload stays first as its progress changes.
        </p>
        <Button size="sm" variant="outline" onClick={() => setProgress((value) => value >= 100 ? 10 : value + 10)}>
          Advance upload
        </Button>
        <UpdatingUploadPublishers upload={upload} other={other} />
        <Presenter />
      </div>
    </LiveActivityProvider>
  );
}

function UpdatingUploadPublishers({ upload, other }: { upload: LiveActivity; other: LiveActivity }) {
  useLiveActivity(upload);
  useLiveActivity(other);
  return null;
}

function PeekDuringCallStory() {
  const peek = useLiveActivityPeek();
  const incoming = useMemo<LiveActivity>(
    () => ({
      id: 'incoming',
      priority: LIVE_ACTIVITY_PRIORITY.urgent,
      tone: 'live',
      icon: Phone,
      title: 'Incoming call — Ada',
      expandPanel: true,
    }),
    [],
  );
  const [ringing, setRinging] = useState(true);
  useLiveActivity(ringing ? incoming : null);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Switch id="ringing" checked={ringing} onCheckedChange={setRinging} />
        <Label htmlFor="ringing">Incoming call (expandPanel)</Label>
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            peek({
              id: `during-call-${Date.now()}`,
              tone: 'primary',
              icon: MessageSquare,
              title: 'New message',
              body: 'Held until the call clears',
            })
          }
        >
          Queue a peek
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Peeks stay queued while expandPanel is on. Turn the call off to watch them play with the remaining timer.
      </p>
      <Presenter />
    </div>
  );
}

function PeekDuringCall() {
  return (
    <LiveActivityProvider>
      <PeekDuringCallStory />
    </LiveActivityProvider>
  );
}

function HoverPausePeek() {
  return (
    <LiveActivityProvider>
      <div className="space-y-4">
        <PeekButton />
        <p className="text-xs text-muted-foreground">
          Hover the peek or focus Dismiss to pause the timer. Move both pointer and focus away to resume.
        </p>
        <Presenter />
      </div>
    </LiveActivityProvider>
  );
}

export default defineDemo({
  entry: '@publikit/live-activity',
  title: 'Live Activity Provider',
  description:
    'The bus behind a dynamic bar. Owners publish ongoing work, peeks and the next event with hooks; one presenter reads the sorted snapshot.',
  covers: ['LiveActivityProvider'],
  stories: [
    {
      name: 'Publishers and a presenter',
      description:
        'Switch publishers on and off and watch the snapshot. A peek stays five seconds; with the presenter unmounted it is shown as a toast instead.',
      render: Bus,
    },
    {
      name: 'Updating upload keeps order',
      description:
        'Equal-priority activities: progress updates upsert in place so the first-published upload stays ahead of the second.',
      render: UpdatingUploadStory,
    },
    {
      name: 'Peek queue during expandPanel',
      description:
        'An incoming-call activity holds peeks until expandPanel clears; then the queue advances with remaining time.',
      render: PeekDuringCall,
    },
    {
      name: 'Hover pauses peek timer',
      description: 'Hover or focus pauses the timer. Leaving resumes the remaining time.',
      render: HoverPausePeek,
    },
  ],
});
