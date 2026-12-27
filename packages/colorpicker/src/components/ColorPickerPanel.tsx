import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Check, Copy, Dices, Pipette, ShieldCheck, Star } from 'lucide-react';
import {
  Button,
  ColorPickerEyeDropper,
  ColorPickerSlider,
  ColorPickerSliderThumb,
  ColorPickerSwatch,
} from '@publikit/ui';
import { cn } from '@publikit/utils';
import { copyText } from '../lib/clipboard';
import { formatAs, hsvaToHex, hueHex, parseHsva, type ColorFormat, type HsvaColor } from '../lib/color-model';
import {
  buildAaCurve,
  contrastRatioHsva,
  getContrastThreshold,
  meetsContrastThreshold,
  supportsContrastLevel,
  type ContrastCategory,
  type ContrastContent,
  type ContrastLevel,
} from '../lib/contrast';
import { fillLabel } from '../lib/labels';
import { colorListIncludes, normalizePresets, type ColorPresets } from '../lib/palette';
import { contrastFallback, randomContrastSafeHsva, randomHsva } from '../lib/random';
import { HAIRLINE_SHADOW, SECTION_LABEL_CLASS, TOOL_BUTTON_CLASS } from '../lib/styles';
import type { ColorPickerClassNames, ColorPickerLabels, ColorPickerSections } from '../types';
import { ColorArea } from './ColorArea';
import { ColorFields } from './ColorFields';
import { ContrastBar } from './ContrastBar';
import { DualPreview } from './DualPreview';
import { HarmonyStrip } from './HarmonyStrip';
import { PresetGroups } from './PresetGroups';
import { SwatchStrip } from './SwatchStrip';
import { TintShadeStrip } from './TintShadeStrip';

const COPIED_RESET_MS = 1600;

function ToolButton({
  label,
  disabled,
  className,
  onClick,
  children,
  pressed,
}: {
  label: string;
  disabled?: boolean;
  className?: string;
  onClick: () => void;
  children: ReactNode;
  pressed?: boolean;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      disabled={disabled}
      className={cn(
        TOOL_BUTTON_CLASS,
        // Favourite star: identity amber (same as Rating), not the warning token.
        pressed && 'text-amber-500 hover:text-amber-500 dark:text-amber-400 dark:hover:text-amber-400',
        className,
      )}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

export interface ColorPickerPanelProps {
  /** The root's color, as the area and sliders edit it. */
  hsva: HsvaColor;
  format: ColorFormat;
  sections: ColorPickerSections;
  disabled?: boolean;
  presets?: ColorPresets;
  recentColors?: string[];
  favoriteColors?: string[];
  onFavoriteToggle?: () => void;
  labels: ColorPickerLabels;
  classNames?: ColorPickerClassNames;
  contrastAgainst?: string;
  contrastCategory: ContrastCategory;
  contrastContent?: ContrastContent;
  contrastLevel: ContrastLevel;
  onContrastCategoryChange: (category: ContrastCategory) => void;
  onContrastLevelChange: (level: ContrastLevel) => void;
  /** A color the panel's own tools made (random, contrast-safe random). */
  onHsvaChange: (next: HsvaColor) => void;
  onFormatChange: (format: ColorFormat) => void;
}

/** Everything below the trigger. Renders inside the picker root, so its parts edit the root's value. */
export function ColorPickerPanel({
  hsva,
  format,
  sections,
  disabled,
  presets,
  recentColors,
  favoriteColors,
  onFavoriteToggle,
  labels,
  classNames,
  contrastAgainst,
  contrastCategory,
  contrastContent,
  contrastLevel,
  onContrastCategoryChange,
  onContrastLevelChange,
  onHsvaChange,
  onFormatChange,
}: ColorPickerPanelProps) {
  const {
    area,
    fields,
    hue,
    alpha,
    preview,
    dualPreview,
    contrast,
    eyedropper,
    random,
    copy,
    harmony,
    tintsShades,
    presets: showPresets,
    recent: showRecent,
    favorites: showFavorites,
  } = sections;

  const hex = hsvaToHex(hsva);
  const [lastCopy, setLastCopy] = useState<{ hex: string; format: ColorFormat } | null>(null);
  const copied = lastCopy?.hex === hex && lastCopy.format === format;
  useEffect(() => {
    if (!lastCopy) return;
    const id = window.setTimeout(() => setLastCopy(null), COPIED_RESET_MS);
    return () => window.clearTimeout(id);
  }, [lastCopy]);

  const surface = useMemo(() => (contrastAgainst ? parseHsva(contrastAgainst) : null), [contrastAgainst]);
  // A translucent backdrop has no unique rendered color without its underlying surface.
  const contrastBg = surface?.a === 1 ? surface : null;

  const aaaAvailable = supportsContrastLevel(contrastCategory, 'AAA', contrastContent);
  const effectiveLevel: ContrastLevel = contrastLevel === 'AAA' && !aaaAvailable ? 'AA' : contrastLevel;

  const showContrastUi = contrast && contrastBg != null;

  const threshold = getContrastThreshold(contrastCategory, effectiveLevel, contrastContent);
  const curveHue = hsva.h;
  const opacity = Math.round(hsva.a * 255) / 255;
  const contrastCurve = useMemo(() => {
    if (!showContrastUi || !contrastBg || !area) return null;
    return buildAaCurve(curveHue, contrastBg, threshold, opacity);
  }, [showContrastUi, contrastBg, area, curveHue, threshold, opacity]);

  const ratio = showContrastUi && contrastBg ? contrastRatioHsva(parseHsva(hex) ?? hsva, contrastBg) : null;
  const passes = ratio != null && meetsContrastThreshold(ratio, threshold);
  const safeAvailable = random && contrastBg && contrastFallback(contrastBg, threshold, opacity) != null;

  const isFavorite = favoriteColors != null && colorListIncludes(favoriteColors, hex);
  const showFavoriteTool = onFavoriteToggle != null && showFavorites;
  const showFavoritesStrip = showFavorites && (favoriteColors?.length ?? 0) > 0;

  const applyRandom = () => {
    onHsvaChange(randomHsva({ alpha: opacity }));
  };

  const applyContrastSafeRandom = () => {
    if (!contrastBg) return;
    const color = randomContrastSafeHsva(contrastBg, contrastCategory, effectiveLevel, contrastContent, {
      alpha: opacity,
    });
    if (color) onHsvaChange(color);
  };

  const copyColor = async () => {
    const ok = await copyText(formatAs(hsva, format, true));
    setLastCopy(ok ? { hex, format } : null);
  };

  const showToolRail = eyedropper || random || copy || showFavoriteTool;
  const showSliders = hue || alpha;
  const showSliderRow = showSliders || preview;
  const hasPresetGroups = showPresets && normalizePresets(presets).length > 0;
  const hasRecent = showRecent && (recentColors?.length ?? 0) > 0;
  const hasPaletteTail = harmony || tintsShades || showFavoritesStrip || hasPresetGroups || hasRecent;
  const showDivider = fields || hasPaletteTail;
  const hasCoreAbove = ratio != null || area || showToolRail || showSliderRow || dualPreview;
  const opaqueHex = hsvaToHex(hsva, false);

  return (
    <>
      {ratio != null && (
        <ContrastBar
          ratio={ratio}
          passes={passes}
          category={contrastCategory}
          disabled={disabled}
          effectiveLevel={effectiveLevel}
          aaaAvailable={aaaAvailable}
          thresholdFor={(level) => getContrastThreshold(contrastCategory, level, contrastContent)}
          labels={labels}
          className={cn('mb-0.5 shrink-0', classNames?.contrastBar)}
          menuClassName={classNames?.contrastMenu}
          onCategoryChange={onContrastCategoryChange}
          onLevelChange={onContrastLevelChange}
        />
      )}

      {area && (
        <ColorArea
          hsva={hsva}
          labels={labels}
          className={cn('shrink-0', classNames?.area)}
          contrastCurve={contrastCurve}
          contrastClassName={classNames?.contrastCurve}
        />
      )}

      {showToolRail && (
        <div className="flex shrink-0 flex-wrap items-center gap-0.5" data-slot="color-picker-tools">
          {eyedropper && (
            <ColorPickerEyeDropper
              aria-label={labels.eyedropper}
              title={labels.eyedropper}
              className={cn(TOOL_BUTTON_CLASS, classNames?.eyedropper)}
            >
              <Pipette className="h-4 w-4" />
            </ColorPickerEyeDropper>
          )}
          {random && (
            <ToolButton label={labels.random} disabled={disabled} className={classNames?.random} onClick={applyRandom}>
              <Dices className="h-4 w-4" />
            </ToolButton>
          )}
          {random && contrastBg && (
            <ToolButton
              label={labels.randomContrastSafe}
              disabled={disabled || !safeAvailable}
              className={classNames?.randomContrastSafe}
              onClick={applyContrastSafeRandom}
            >
              <ShieldCheck className="h-4 w-4" />
            </ToolButton>
          )}
          {copy && (
            <ToolButton
              label={copied ? labels.copied : labels.copy}
              disabled={disabled}
              className={cn(copied && 'text-success hover:text-success', classNames?.copy)}
              onClick={() => void copyColor()}
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </ToolButton>
          )}
          {showFavoriteTool && (
            <ToolButton
              label={isFavorite ? labels.favoriteRemove : labels.favoriteAdd}
              disabled={disabled}
              className={classNames?.favorite}
              pressed={isFavorite}
              onClick={() => onFavoriteToggle()}
            >
              <Star className={cn('h-4 w-4', isFavorite && 'fill-current')} />
            </ToolButton>
          )}
        </div>
      )}

      {random && contrastBg && !safeAvailable && (
        <p className="text-xs text-muted-foreground" role="status">{labels.contrastUnavailable}</p>
      )}

      {showSliderRow && (
        <div className="flex shrink-0 items-center gap-3">
          {showSliders && (
            <div className="flex min-w-0 flex-1 flex-col justify-center gap-2.5">
              {hue && (
                <ColorPickerSlider channel="hue" className={classNames?.hue}>
                  <ColorPickerSliderThumb className="motion-reduce:transition-none" aria-label={labels.hue}>
                    <span className="absolute inset-[3px] rounded-full" style={{ backgroundColor: hueHex(hsva.h) }} aria-hidden />
                  </ColorPickerSliderThumb>
                </ColorPickerSlider>
              )}
              {alpha && (
                <ColorPickerSlider channel="alpha" className={classNames?.alpha}>
                  <ColorPickerSliderThumb className="motion-reduce:transition-none" aria-label={labels.alpha}>
                    <span className="absolute inset-[3px] rounded-full" style={{ backgroundColor: opaqueHex }} aria-hidden />
                  </ColorPickerSliderThumb>
                </ColorPickerSlider>
              )}
            </div>
          )}
          {preview && (
            <ColorPickerSwatch
              aria-label={fillLabel(labels.preview, { color: hex })}
              className={cn('rounded-full', HAIRLINE_SHADOW, !showSliders && 'mx-auto', classNames?.preview)}
            />
          )}
        </div>
      )}

      {dualPreview && <DualPreview surface={surface ? contrastAgainst : undefined} labels={labels} className={classNames?.dualPreview} />}

      {showDivider && hasCoreAbove && <div className="my-1 h-px shrink-0 bg-border/50" />}

      {fields && (
        <div className="shrink-0">
          <ColorFields
            format={format}
            alpha={alpha}
            disabled={disabled}
            labels={labels}
            classNames={classNames}
            onFormatChange={onFormatChange}
          />
        </div>
      )}

      {hasPaletteTail && (
        <div className="flex flex-col gap-3.5" data-slot="color-picker-palette">
          {harmony && <HarmonyStrip hsva={hsva} disabled={disabled} labels={labels} className={classNames?.harmony} />}

          {tintsShades && <TintShadeStrip hsva={hsva} labels={labels} className={classNames?.tintsShades} />}

          {showFavoritesStrip && (
            <div className="flex flex-col gap-1.5" data-slot="color-picker-favorites">
              <span className={SECTION_LABEL_CLASS}>{labels.favorites}</span>
              <SwatchStrip colors={favoriteColors ?? []} ariaLabel={labels.favorites} className={classNames?.favorites} />
            </div>
          )}

          {hasPresetGroups && <PresetGroups presets={presets} labels={labels} className={classNames?.presets} />}

          {hasRecent && (
            <div className="flex flex-col gap-1.5" data-slot="color-picker-recent">
              <span className={SECTION_LABEL_CLASS}>{labels.recent}</span>
              <SwatchStrip colors={recentColors ?? []} ariaLabel={labels.recent} className={classNames?.recent} />
            </div>
          )}
        </div>
      )}
    </>
  );
}
