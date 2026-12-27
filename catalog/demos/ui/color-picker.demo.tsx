import { useState } from 'react';
import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerAreaCanvas,
  ColorPickerAreaThumb,
  ColorPickerChannelInput,
  ColorPickerEyeDropper,
  ColorPickerInput,
  ColorPickerSlider,
  ColorPickerSliderThumb,
  ColorPickerSwatch,
  ColorPickerSwatches,
  ColorPickerSwatchItem,
} from '@publikit/ui';
import { defineDemo } from '../../kit';

const PRESETS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899'];

function Composed() {
  const [color, setColor] = useState('#3b82f6');
  return (
    <ColorPicker aria-label="Accent color" value={color} onValueChange={setColor} className="w-64 space-y-3">
      <ColorPickerArea>
        <ColorPickerAreaThumb />
      </ColorPickerArea>
      <div className="flex items-center gap-2">
        <ColorPickerEyeDropper />
        <div className="flex-1 space-y-2">
          <ColorPickerSlider channel="hue">
            <ColorPickerSliderThumb />
          </ColorPickerSlider>
          <ColorPickerSlider channel="alpha">
            <ColorPickerSliderThumb />
          </ColorPickerSlider>
        </div>
        <ColorPickerSwatch />
      </div>
      <ColorPickerInput aria-label="Hex" />
      <ColorPickerSwatches aria-label="Presets">
        {PRESETS.map((preset) => (
          <ColorPickerSwatchItem key={preset} value={preset} />
        ))}
      </ColorPickerSwatches>
      <code className="block text-xs text-muted-foreground">{color}</code>
    </ColorPicker>
  );
}

function Channels() {
  const [color, setColor] = useState('#22c55e');
  return (
    <div className="grid max-w-md gap-6 sm:grid-cols-2">
      <ColorPicker aria-label="RGB" space="srgb" format="hex" value={color} onValueChange={setColor} className="space-y-2">
        <p className="text-xs font-medium">sRGB</p>
        <div className="grid grid-cols-3 gap-1.5">
          <ColorPickerChannelInput channel="red" />
          <ColorPickerChannelInput channel="green" />
          <ColorPickerChannelInput channel="blue" />
        </div>
      </ColorPicker>
      <ColorPicker aria-label="HSL" space="hsl" format="hex" value={color} onValueChange={setColor} className="space-y-2">
        <p className="text-xs font-medium">HSL</p>
        <div className="grid grid-cols-3 gap-1.5">
          <ColorPickerChannelInput channel="hue" />
          <ColorPickerChannelInput channel="saturation" />
          <ColorPickerChannelInput channel="lightness" />
        </div>
      </ColorPicker>
    </div>
  );
}

function Vertical() {
  return (
    <ColorPicker aria-label="Vertical" defaultValue="#8b5cf6" className="flex h-48 w-72 gap-3">
      <ColorPickerArea className="aspect-auto h-full flex-1">
        <ColorPickerAreaThumb />
      </ColorPickerArea>
      <ColorPickerSlider channel="hue" orientation="vertical">
        <ColorPickerSliderThumb />
      </ColorPickerSlider>
      <ColorPickerSlider channel="alpha" orientation="vertical">
        <ColorPickerSliderThumb />
      </ColorPickerSlider>
    </ColorPicker>
  );
}

function Oklch() {
  return (
    <ColorPicker aria-label="OKLCH" space="oklch" defaultValue="oklch(0.62 0.19 259)" className="w-64 space-y-3">
      <ColorPickerArea x="chroma" y="lightness">
        <ColorPickerAreaCanvas />
        <ColorPickerAreaThumb />
      </ColorPickerArea>
      <ColorPickerSlider channel="hue">
        <ColorPickerSliderThumb />
      </ColorPickerSlider>
      <ColorPickerInput aria-label="OKLCH value" />
    </ColorPicker>
  );
}

function States() {
  return (
    <div className="grid max-w-md gap-6 sm:grid-cols-2">
      <ColorPicker aria-label="Disabled" defaultValue="#06b6d4" disabled className="space-y-2">
        <p className="text-xs font-medium">Disabled</p>
        <ColorPickerSlider channel="hue">
          <ColorPickerSliderThumb />
        </ColorPickerSlider>
        <ColorPickerInput aria-label="Hex" />
      </ColorPicker>
      <ColorPicker aria-label="Read-only" defaultValue="#f97316" readOnly className="space-y-2">
        <p className="text-xs font-medium">Read-only</p>
        <ColorPickerSlider channel="hue">
          <ColorPickerSliderThumb />
        </ColorPickerSlider>
        <ColorPickerInput aria-label="Hex" />
      </ColorPicker>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Color picker parts',
  description:
    'The UI SDK color picker parts, styled. Compose them inside one root; `@publikit/colorpicker` is the ready-made picker built from them.',
  covers: [
    'ColorPicker',
    'ColorPickerArea',
    'ColorPickerAreaCanvas',
    'ColorPickerAreaThumb',
    'ColorPickerSlider',
    'ColorPickerSliderThumb',
    'ColorPickerInput',
    'ColorPickerChannelInput',
    'ColorPickerSwatch',
    'ColorPickerEyeDropper',
    'ColorPickerSwatches',
    'ColorPickerSwatchItem',
  ],
  stories: [
    { name: 'Composed', description: 'Area, sliders, eyedropper, text input and presets on one value.', render: Composed },
    {
      name: 'Channels',
      description: 'Channel inputs follow the root `space`: red/green/blue in sRGB, hue/saturation/lightness in HSL.',
      render: Channels,
    },
    {
      name: 'OKLCH',
      description: 'No gradient draws chroma by lightness, so `ColorPickerAreaCanvas` paints it; colors outside sRGB stay transparent.',
      render: Oklch,
    },
    { name: 'Vertical', description: '`orientation="vertical"` sliders grow upward.', render: Vertical },
    { name: 'States', render: States },
  ],
});
