import { InfoTooltip, Input } from '@publikit/ui';
import { defineDemo } from '../../kit';

const SIDES = ['top', 'right', 'bottom', 'left'] as const;

function Basic() {
  return (
    <p className="text-sm">
      Retention period
      <InfoTooltip>Items older than this are archived, not deleted.</InfoTooltip>
    </p>
  );
}

function Sides() {
  return (
    <div className="flex flex-wrap items-center gap-6 text-sm">
      {SIDES.map((side) => (
        <span key={side}>
          {side}
          <InfoTooltip side={side} label={`About ${side}`}>
            Opens on the {side}.
          </InfoTooltip>
        </span>
      ))}
    </div>
  );
}

function RichContent() {
  return (
    <p className="text-sm">
      Publishing profile
      <InfoTooltip label="About publishing profiles" contentClassName="max-w-[240px]" className="text-primary">
        <p className="font-medium">What is a publishing profile?</p>
        <p>
          The set of activities your office runs: web, TV or print. Declaring one opens the matching apps; you can
          change it at any time in Settings.
        </p>
      </InfoTooltip>
    </p>
  );
}

function NextToField() {
  return (
    <div className="max-w-xs space-y-1.5">
      <label htmlFor="info-tooltip-slug" className="text-sm font-medium">
        Office address
        <InfoTooltip label="About the office address">
          Lowercase letters, numbers and dashes. It becomes part of every link you share.
        </InfoTooltip>
      </label>
      <Input id="info-tooltip-slug" defaultValue="harbour-media" />
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Info Tooltip',
  description: 'An icon-only trigger that reveals a short explanation on hover or focus.',
  covers: ['InfoTooltip'],
  stories: [
    { name: 'Basic', render: Basic },
    { name: 'Sides', render: Sides },
    { name: 'Rich content and classes', render: RichContent },
    { name: 'Next to a field label', render: NextToField },
  ],
});
