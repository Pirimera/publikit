import { useMemo, useState } from 'react';
import { ToggleGroup, ToggleGroupItem } from '@publikit/ui';
import { cn } from '@publikit/utils';
import type { HsvaColor } from '../lib/color-model';
import { fillLabel } from '../lib/labels';
import { HARMONY_MODES, harmonyColors, type HarmonyMode } from '../lib/palette';
import { SECTION_LABEL_CLASS } from '../lib/styles';
import type { ColorPickerLabels } from '../types';
import { SwatchStrip } from './SwatchStrip';

/** Full name (accessible name and tooltip) and short visible tag of a mode. */
function harmonyModeLabels(mode: HarmonyMode, labels: ColorPickerLabels): { name: string; short: string } {
  switch (mode) {
    case 'complementary':
      return { name: labels.harmonyComplementary, short: labels.harmonyComplementaryShort };
    case 'analogous':
      return { name: labels.harmonyAnalogous, short: labels.harmonyAnalogousShort };
    case 'triad':
      return { name: labels.harmonyTriad, short: labels.harmonyTriadShort };
    case 'split':
      return { name: labels.harmonySplit, short: labels.harmonySplitShort };
    case 'tetradic':
      return { name: labels.harmonyTetradic, short: labels.harmonyTetradicShort };
    default: {
      const _exhaustive: never = mode;
      return _exhaustive;
    }
  }
}

/** The full name, with the visible tag when the name does not hold it as a word: speech input goes by what is seen. */
function accessibleModeName({ name, short }: { name: string; short: string }): string {
  return name.toLowerCase().split(/\s+/).includes(short.toLowerCase()) ? name : `${name}, ${short}`;
}

export function HarmonyStrip({
  hsva,
  disabled,
  labels,
  className,
}: {
  hsva: HsvaColor;
  disabled?: boolean;
  labels: ColorPickerLabels;
  className?: string;
}) {
  const [mode, setMode] = useState<HarmonyMode>('complementary');
  const colors = useMemo(() => harmonyColors(hsva, mode), [hsva, mode]);

  return (
    <div className={cn('flex flex-col gap-1.5', className)} data-slot="color-picker-harmony">
      <span className={SECTION_LABEL_CLASS}>{labels.harmony}</span>
      <ToggleGroup
        aria-label={labels.harmony}
        value={mode}
        // A single-choice strip always keeps one mode: pressing the active one again is ignored.
        onValueChange={(next) => {
          const found = HARMONY_MODES.find((item) => item === next);
          if (found) setMode(found);
        }}
        disabled={disabled}
        spacing={0.5}
        size="sm"
        className="grid w-full grid-cols-5 rounded-md bg-muted/40 p-0.5"
      >
        {HARMONY_MODES.map((item) => {
          const { name, short } = harmonyModeLabels(item, labels);
          return (
            <ToggleGroupItem
              key={item}
              value={item}
              aria-label={accessibleModeName({ name, short })}
              title={name}
              className="h-auto min-h-6 min-w-0 truncate rounded px-0.5 py-1 text-[10px] font-medium leading-none text-muted-foreground hover:bg-transparent hover:text-foreground data-[pressed]:bg-background data-[pressed]:text-foreground data-[pressed]:shadow-sm"
            >
              {short}
            </ToggleGroupItem>
          );
        })}
      </ToggleGroup>
      <SwatchStrip
        colors={colors}
        ariaLabel={fillLabel(labels.harmonyColors, { mode: harmonyModeLabels(mode, labels).name })}
      />
    </div>
  );
}
