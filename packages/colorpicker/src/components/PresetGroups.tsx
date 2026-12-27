import { cn } from '@publikit/utils';
import { fillLabel } from '../lib/labels';
import { normalizePresets, type ColorPresets } from '../lib/palette';
import { SECTION_LABEL_CLASS } from '../lib/styles';
import type { ColorPickerLabels } from '../types';
import { SwatchStrip } from './SwatchStrip';

export function PresetGroups({
  presets,
  labels,
  className,
}: {
  presets?: ColorPresets;
  labels: ColorPickerLabels;
  className?: string;
}) {
  const groups = normalizePresets(presets);
  if (groups.length === 0) return null;

  const singleUnlabeled = groups.length === 1 && !groups[0]?.label;

  return (
    <div className={cn('flex flex-col gap-2', className)} data-slot="color-picker-presets">
      {groups.map((group, index) => (
        <div key={group.id ?? `${group.label}-${index}`} className="flex flex-col gap-1.5">
          {group.label ? <span className={SECTION_LABEL_CLASS}>{group.label}</span> : null}
          <SwatchStrip
            colors={group.colors}
            ariaLabel={
              group.label ||
              (singleUnlabeled ? labels.presets : fillLabel(labels.presetsGroup, { index: index + 1 }))
            }
          />
        </div>
      ))}
    </div>
  );
}
