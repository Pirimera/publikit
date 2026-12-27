import { cn } from '@publikit/utils';
import { Play, Pause, Volume2, VolumeX, Maximize, Minimize, Settings, Subtitles, PictureInPicture2, SkipForward } from 'lucide-react';
import {
  PlayButton,
  MuteButton,
  FullscreenButton,
  TimeSlider,
  VolumeSlider,
  Time,
  CaptionsButton,
  PiPButton,
  Controls,
  Menu,
  PlaybackRateRadioGroup,
  QualityRadioGroup,
} from '@videojs/react';
import { useTranslator } from '@videojs/react/i18n';
import { DEFAULT_VIDEO_CONTROL_LABELS, type VideoControlLabels } from '../labels';

export interface VideoPlayerControlsProps {
  autoplay?: boolean;
  onAutoplayChange?: (value: boolean) => void;
  labels?: Partial<VideoControlLabels>;
}

/**
 * Full control bar: play, volume, time, captions, settings, picture-in-picture, fullscreen.
 * White/black here are media scrims over video frames — intentionally theme-independent.
 */
export function VideoPlayerControls({ autoplay, onAutoplayChange, labels: labelsProp }: VideoPlayerControlsProps) {
  const labels = labelsProp ? { ...DEFAULT_VIDEO_CONTROL_LABELS, ...labelsProp } : DEFAULT_VIDEO_CONTROL_LABELS;
  const t = useTranslator();
  const playbackRateLabel = t('menu.playbackRate', { default: 'Playback rate' });
  const qualityLabel = t('menu.quality', { default: 'Quality' });

  return (
    <Controls.Root>
      <Controls.Backdrop className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/80 via-black/40 to-transparent pointer-events-none transition-opacity [&:not([data-visible])]:opacity-0" />
      <Controls.Content className="absolute inset-0 flex flex-col justify-end pointer-events-none transition-opacity duration-300 [&:not([data-visible]):not(:has(:focus-visible))]:opacity-0">
        <div className="relative z-10 px-3 pb-2">
          {/* Media time scrubbers stay left-to-right in every locale (fill/thumb use physical slider geometry). */}
          <TimeSlider.Root dir="ltr" className="group/slider pointer-events-auto relative flex h-5 w-full cursor-pointer touch-none select-none items-end">
            <TimeSlider.Track className="relative h-1 w-full rounded-full bg-white/30 group-hover/slider:h-1.5 transition-all overflow-hidden">
              <TimeSlider.Fill className="absolute h-full rounded-full bg-primary w-[var(--media-slider-fill)]" />
              <TimeSlider.Buffer className="absolute h-full rounded-full bg-white/40 w-[var(--media-slider-buffer)]" />
            </TimeSlider.Track>
            <TimeSlider.Thumb className="absolute top-1/2 left-[var(--media-slider-fill)] -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-primary opacity-0 group-hover/slider:opacity-100 transition-opacity" />
            <TimeSlider.Preview className="absolute flex flex-col items-center bottom-full mb-2 pointer-events-none opacity-0 data-pointing:opacity-100 transition-opacity">
              <TimeSlider.Value type="pointer" className="rounded bg-black/90 px-2 py-1 text-xs font-medium text-white" />
            </TimeSlider.Preview>
          </TimeSlider.Root>

          <div className="flex items-center justify-between mt-1">
            <div className="flex items-center gap-0.5 pointer-events-auto">
              <PlayButton
                className="w-8 h-8 flex items-center justify-center rounded-full text-white hover:bg-white/10 transition-colors"
                render={(props, state) => (
                  <button {...props}>
                    {state.paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                  </button>
                )}
              />

              <div className="group/volume flex items-center">
                <MuteButton
                  className="w-8 h-8 flex items-center justify-center rounded-full text-white hover:bg-white/10 transition-colors"
                  render={(props, state) => (
                    <button {...props}>
                      {state.muted || state.volumeLevel === 'off' ? (
                        <VolumeX className="w-4 h-4" />
                      ) : (
                        <Volume2 className="w-4 h-4" />
                      )}
                    </button>
                  )}
                />
                <div className="w-0 opacity-0 overflow-hidden transition-all duration-200 @max-[27rem]/player:hidden group-hover/volume:ms-1 group-hover/volume:w-16 group-hover/volume:opacity-100 focus-within:ms-1 focus-within:w-16 focus-within:opacity-100">
                  <VolumeSlider.Root dir="ltr" className="relative flex h-8 w-full cursor-pointer touch-none select-none items-center">
                    <VolumeSlider.Track className="relative h-1 w-full rounded-full bg-white/30 overflow-hidden">
                      <VolumeSlider.Fill className="absolute h-full rounded-full bg-white w-[var(--media-slider-fill)]" />
                    </VolumeSlider.Track>
                    <VolumeSlider.Thumb className="absolute top-1/2 left-[var(--media-slider-fill)] -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-white" />
                  </VolumeSlider.Root>
                </div>
              </div>

              <Time.Group className="@max-[23rem]/player:hidden flex items-center text-white text-xs font-medium ms-1.5 tabular-nums">
                <Time.Value type="current" />
                <Time.Separator className="mx-1 text-white/90">/</Time.Separator>
                <Time.Value type="duration" className="text-white/60" />
              </Time.Group>
            </div>

            <div className="flex items-center gap-0.5 pointer-events-auto">
              {onAutoplayChange && (
                <button
                  onClick={() => onAutoplayChange(!autoplay)}
                  className={cn(
                    'w-8 h-8 flex items-center justify-center rounded-full text-white hover:bg-white/10 transition-colors',
                    autoplay && 'bg-white/25',
                  )}
                  type="button"
                  title={autoplay ? labels.autoplayOn : labels.autoplayOff}
                  aria-label={autoplay ? labels.autoplayOn : labels.autoplayOff}
                  aria-pressed={autoplay}
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              )}

              <CaptionsButton
                className={(state) => cn(
                  'w-8 h-8 flex items-center justify-center rounded-full text-white hover:bg-white/10 transition-colors',
                  state.subtitlesShowing && 'bg-white/25',
                )}
                render={(props) => (
                  <button {...props}>
                    <Subtitles className="w-4 h-4" />
                  </button>
                )}
              />

              <Menu.Root side="top" align="end">
                <Menu.Trigger
                  className="w-8 h-8 flex items-center justify-center rounded-full text-white hover:bg-white/10 transition-colors"
                  aria-label={labels.settings}
                >
                  <Settings className="w-4 h-4" />
                </Menu.Trigger>
                <Menu.Popup className="mb-2 min-w-[180px] rounded-lg bg-black/90 p-1 text-white shadow-lg backdrop-blur-sm">
                  <Menu.Content>
                    <PlaybackRateRadioGroup.Root>
                      <Menu.Root>
                        <Menu.Trigger className="flex w-full items-center justify-between rounded px-2 py-1.5 text-start text-xs text-white/80 hover:bg-white/10 hover:text-white">
                          {playbackRateLabel}
                          <PlaybackRateRadioGroup.Value />
                        </Menu.Trigger>
                        <Menu.Content>
                          <PlaybackRateRadioGroup.Options
                            renderItem={(props, item) => (
                              <Menu.RadioItem {...props} className="flex w-full items-center justify-between rounded px-2 py-1.5 text-xs text-white/80 hover:bg-white/10 hover:text-white">
                                {item.label}
                                <Menu.ItemIndicator checked={item.checked} />
                              </Menu.RadioItem>
                            )}
                          />
                        </Menu.Content>
                      </Menu.Root>
                    </PlaybackRateRadioGroup.Root>
                    <QualityRadioGroup.Root>
                      <Menu.Root>
                        <Menu.Trigger className="flex w-full items-center justify-between rounded px-2 py-1.5 text-start text-xs text-white/80 hover:bg-white/10 hover:text-white">
                          {qualityLabel}
                          <QualityRadioGroup.Value />
                        </Menu.Trigger>
                        <Menu.Content>
                          <QualityRadioGroup.Options
                            renderItem={(props, item) => (
                              <Menu.RadioItem {...props} className="flex w-full items-center justify-between rounded px-2 py-1.5 text-xs text-white/80 hover:bg-white/10 hover:text-white">
                                {item.label}
                                <Menu.ItemIndicator checked={item.checked} />
                              </Menu.RadioItem>
                            )}
                          />
                        </Menu.Content>
                      </Menu.Root>
                    </QualityRadioGroup.Root>
                  </Menu.Content>
                </Menu.Popup>
              </Menu.Root>

              <PiPButton
                className={(state) => cn(
                  '@max-[19rem]/player:hidden w-8 h-8 flex items-center justify-center rounded-full text-white hover:bg-white/10 transition-colors',
                  state.pip && 'bg-white/25',
                )}
                render={(props) => (
                  <button {...props}>
                    <PictureInPicture2 className="w-4 h-4" />
                  </button>
                )}
              />

              <FullscreenButton
                className="w-8 h-8 flex items-center justify-center rounded-full text-white hover:bg-white/10 transition-colors"
                render={(props, state) => (
                  <button {...props}>
                    {state.fullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
                  </button>
                )}
              />
            </div>
          </div>
        </div>
      </Controls.Content>
    </Controls.Root>
  );
}
