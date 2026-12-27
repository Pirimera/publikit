import { useContext, useState, type ReactNode } from 'react';
import { PopoverContent, ScrollArea, type PopoverContentProps } from '@publikit/ui';
import { cn } from '@publikit/utils';
import type { ContrastCategory, ContrastContent, ContrastLevel } from '../lib/contrast';
import type { ColorPresets } from '../lib/palette';
import { ColorPickerPopoverContext, useColorPickerContext } from '../lib/picker-context';
import { resolveColorPickerSections } from '../lib/sections';
import { INLINE_PANEL_CLASS, POPOVER_CONTENT_CLASS } from '../lib/styles';
import type { ColorPickerClassNames, ColorPickerSections } from '../types';
import { ColorPickerPanel } from './ColorPickerPanel';

/** Where the popover opens; ignored by a panel in the page. */
type ColorPickerPlacement = Pick<
  PopoverContentProps,
  'side' | 'align' | 'sideOffset' | 'alignOffset' | 'anchor' | 'collisionPadding' | 'initialFocus'
>;

export interface ColorPickerContentProps extends ColorPickerPlacement {
  /** Section visibility. Omitted keys default to on; the alpha slider also needs the root's `alpha`. */
  sections?: Partial<ColorPickerSections>;
  /** Flat `string[]` or labeled groups (`{ label, colors }[]`) for brand/theme tokens. */
  presets?: ColorPresets;
  /**
   * Opaque background to measure WCAG contrast against. Adds the ratio row and the pass/fail
   * boundary on the area.
   */
  contrastAgainst?: string;
  /** Default `normal-text`; `auto` derives large vs normal text from `contrastContent`. */
  contrastCategory?: ContrastCategory;
  onContrastCategoryChange?: (category: ContrastCategory) => void;
  /** What the color is applied to; drives `auto`. */
  contrastContent?: ContrastContent;
  /** Default `AA`. AAA is text-only. */
  contrastLevel?: ContrastLevel;
  onContrastLevelChange?: (level: ContrastLevel) => void;
  /** Stays above the scrolling panel, like style chips. */
  header?: ReactNode;
  /** Stays below the scrolling panel, like a clear action. */
  footer?: ReactNode;
  className?: string;
  classNames?: ColorPickerClassNames;
}

/**
 * The panel: area, sliders, fields, palettes and contrast guidance. Inside a
 * `ColorPickerPopover` it is the popup and takes the placement props; on its own it
 * sits in the page. It is at most as tall as the room it has, and the body scrolls
 * between `header` and `footer`.
 */
export function ColorPickerContent({
  side = 'bottom',
  align = 'start',
  sideOffset,
  alignOffset,
  anchor,
  collisionPadding,
  initialFocus,
  sections: sectionsProp,
  presets,
  contrastAgainst,
  contrastCategory: contrastCategoryProp,
  onContrastCategoryChange,
  contrastContent,
  contrastLevel: contrastLevelProp,
  onContrastLevelChange,
  header,
  footer,
  className,
  classNames,
}: ColorPickerContentProps) {
  const picker = useColorPickerContext('ColorPickerContent');
  const inPopover = useContext(ColorPickerPopoverContext);
  const sections = resolveColorPickerSections(sectionsProp, picker.alpha ? undefined : false);

  const [internalCategory, setInternalCategory] = useState<ContrastCategory>('normal-text');
  const [internalLevel, setInternalLevel] = useState<ContrastLevel>('AA');
  const contrastCategory = contrastCategoryProp ?? internalCategory;
  const contrastLevel = contrastLevelProp ?? internalLevel;
  const setContrastCategory = (next: ContrastCategory) => {
    if (contrastCategoryProp === undefined) setInternalCategory(next);
    onContrastCategoryChange?.(next);
  };
  const setContrastLevel = (next: ContrastLevel) => {
    if (contrastLevelProp === undefined) setInternalLevel(next);
    onContrastLevelChange?.(next);
  };

  const body = (
    <>
      {header ? (
        <div className="shrink-0 px-4 pt-4" data-slot="color-picker-header">
          {header}
        </div>
      ) : null}
      {/* The surface only has a max-height, so a percentage height on the viewport never resolves; flex sizes it instead. */}
      <ScrollArea
        className="flex min-h-0 flex-1 flex-col"
        viewportClassName="min-h-0 flex-1 overscroll-contain"
        contentClassName="flex flex-col gap-3.5 p-4"
      >
        <ColorPickerPanel
          hsva={picker.hsva}
          format={picker.format}
          sections={sections}
          disabled={picker.disabled}
          presets={presets}
          recentColors={picker.recentColors}
          favoriteColors={picker.favoriteColors}
          onFavoriteToggle={picker.toggleFavorite}
          labels={picker.labels}
          classNames={classNames}
          contrastAgainst={contrastAgainst}
          contrastCategory={contrastCategory}
          contrastContent={contrastContent}
          contrastLevel={contrastLevel}
          onContrastCategoryChange={setContrastCategory}
          onContrastLevelChange={setContrastLevel}
          onHsvaChange={picker.setHsva}
          onFormatChange={picker.setFormat}
        />
      </ScrollArea>
      {footer ? (
        <div className="shrink-0 px-4 pb-4" data-slot="color-picker-footer">
          {footer}
        </div>
      ) : null}
    </>
  );

  if (inPopover) {
    return (
      <PopoverContent
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        anchor={anchor}
        collisionPadding={collisionPadding}
        initialFocus={initialFocus}
        aria-label={picker.labels.swatch}
        className={cn(POPOVER_CONTENT_CLASS, className)}
      >
        {body}
      </PopoverContent>
    );
  }

  return (
    <div
      className={cn(INLINE_PANEL_CLASS, 'rounded-lg border bg-popover text-popover-foreground', className)}
      data-slot="color-picker-content"
    >
      {body}
    </div>
  );
}
