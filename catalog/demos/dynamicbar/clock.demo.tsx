import { useState } from 'react';
import { DynamicBarClock, type DynamicBarClockLabels } from '@publikit/dynamicbar';
import type { LiveCountdown } from '@publikit/live-activity';
import { defineDemo, usePreviewEnv } from '../../kit';
import { minutesFromNow, nextMeeting } from './sample';

const LABELS: DynamicBarClockLabels = {
  clock: 'Current time',
  startingNow: 'Now',
  upcoming: ({ title, time }) => `${title} starts at ${time}`,
};

function Clock() {
  const { locale } = usePreviewEnv();
  return (
    <div className="flex flex-wrap items-center gap-6">
      <DynamicBarClock locale={locale} focused countdown={null} labels={LABELS} layout="inline" />
      <DynamicBarClock locale={locale} focused={false} countdown={null} labels={LABELS} layout="inline" />
    </div>
  );
}

function Countdown() {
  const { locale } = usePreviewEnv();
  const [countdowns] = useState<LiveCountdown[]>(() => [
    nextMeeting(25),
    { id: 'long', title: 'Quarterly planning with the regional editors', startsAt: minutesFromNow(58) },
    { id: 'now', title: 'Stand-up', startsAt: minutesFromNow(-1) },
  ]);
  return (
    <div className="flex flex-wrap items-center gap-6">
      {countdowns.map((countdown) => (
        <DynamicBarClock key={countdown.id} locale={locale} focused countdown={countdown} labels={LABELS} layout="inline" />
      ))}
      <DynamicBarClock locale={locale} focused={false} countdown={countdowns[0]} labels={LABELS} layout="inline" />
    </div>
  );
}

function FarEvent() {
  const { locale } = usePreviewEnv();
  const [countdown] = useState<LiveCountdown>(() => ({ id: 'far', title: 'Board meeting', startsAt: minutesFromNow(180) }));
  return <DynamicBarClock locale={locale} focused countdown={countdown} labels={LABELS} layout="inline" />;
}

function Overlay() {
  const { locale } = usePreviewEnv();
  const [countdown] = useState(() => nextMeeting(12));
  return (
    <div className="space-y-3 p-4">
      <div className="relative h-9 rounded-md border border-dashed">
        <DynamicBarClock locale={locale} focused countdown={null} labels={LABELS} />
      </div>
      <div className="relative h-9 rounded-md border border-dashed">
        <DynamicBarClock locale={locale} focused countdown={countdown} labels={LABELS} />
      </div>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/dynamicbar',
  title: 'Dynamic Bar Clock',
  description:
    'A minute-aligned clock chip that turns into a countdown when the next event starts within an hour. Dates and numbers follow the locale.',
  covers: ['DynamicBarClock'],
  stories: [
    { name: 'Clock', description: 'Focused and unfocused. The tooltip shows the date.', render: Clock },
    {
      name: 'Countdown',
      description: 'An event in 25 minutes, a long title, one that is starting now, and the unfocused chip.',
      render: Countdown,
    },
    { name: 'Event more than an hour away', description: 'Stays a clock.', render: FarEvent },
    {
      name: 'Overlay layout',
      description:
        'The default layout pins the chip to the physical edge opposite the OS window controls of the strip it is in (the dashed box).',
      render: Overlay,
    },
  ],
});
