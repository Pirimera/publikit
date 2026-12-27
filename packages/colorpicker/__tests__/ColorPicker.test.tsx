import { act, fireEvent, render, screen, within } from '@testing-library/react';
import axe from 'axe-core';
import { useState } from 'react';
import { describe, expect, it, vi } from 'bun:test';
import {
  ColorPicker,
  ColorPickerContent,
  ColorPickerField,
  ColorPickerInputGroup,
  ColorPickerPopover,
  ColorPickerTrigger,
  type ColorPickerContentProps,
} from '../src';
import { parseHsva } from '../src/lib/color-model';
import type { ColorPickerProps, ColorPickerSections } from '../src/types';

const quietTools: Partial<ColorPickerSections> = {
  eyedropper: false,
  random: false,
  copy: false,
};

const quietPalette: Partial<ColorPickerSections> = {
  harmony: false,
  tintsShades: false,
  dualPreview: false,
};

function commit(input: HTMLElement, text: string) {
  fireEvent.change(input, { target: { value: text } });
  fireEvent.keyDown(input, { key: 'Enter' });
}

function emitted(onChange: ReturnType<typeof vi.fn>) {
  const value = onChange.mock.lastCall?.[0];
  if (typeof value !== 'string') throw new Error('expected an emitted value');
  const hsva = parseHsva(value);
  if (!hsva) throw new Error(`expected a color: ${value}`);
  return hsva;
}

async function expectNoSeriousViolations(container: HTMLElement) {
  const results = await axe.run(container, { rules: { region: { enabled: false } } });
  const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serious).toEqual([]);
}

type RootProps = Omit<ColorPickerProps, 'children'>;

/** A panel in the page: root plus content, the shape most panel behavior is tested on. */
function Panel({ content, ...root }: RootProps & { content?: ColorPickerContentProps }) {
  return (
    <ColorPicker {...root}>
      <ColorPickerContent {...content} />
    </ColorPicker>
  );
}

/** The popover composition: swatch trigger, panel, and the color field beside it. */
function PopoverPicker({
  open,
  onOpenChange,
  content,
  ...root
}: RootProps & { open?: boolean; onOpenChange?: (open: boolean) => void; content?: ColorPickerContentProps }) {
  return (
    <ColorPicker {...root}>
      <ColorPickerPopover open={open} onOpenChange={onOpenChange}>
        <ColorPickerTrigger />
        <ColorPickerContent {...content} />
      </ColorPickerPopover>
      <ColorPickerField />
    </ColorPicker>
  );
}

/** A consumer that stores what the picker emits, as forms do. */
function Controlled({
  initial,
  onSeen,
  ...rest
}: Omit<RootProps, 'value' | 'onChange'> & { initial: string; onSeen?: (value: string) => void; content?: ColorPickerContentProps }) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <Panel
        {...rest}
        value={value}
        onChange={(next) => {
          setValue(next);
          onSeen?.(next);
        }}
      />
      <output data-testid="value">{value}</output>
    </>
  );
}

describe('ColorPicker', () => {
  it('composes a swatch trigger and a field on one root, named by labels', () => {
    render(
      <ColorPicker value="#2563eb" onChange={vi.fn()} alpha={false} labels={{ swatch: 'Pick color', hex: 'Hex value' }} className="cp-root">
        <ColorPickerPopover>
          <ColorPickerTrigger className="cp-swatch" />
          <ColorPickerContent />
        </ColorPickerPopover>
        <ColorPickerField className="cp-hex" />
      </ColorPicker>,
    );

    const root = document.querySelector('[data-slot="color-picker"]');
    expect(root?.className).toContain('cp-root');
    const swatch = screen.getByRole('button', { name: 'Pick color' });
    expect(swatch.dataset.slot).toBe('color-picker-trigger');
    expect(swatch.className).toContain('cp-swatch');
    expect(root?.contains(swatch)).toBe(true);

    const hex = screen.getByRole('textbox', { name: 'Hex value' });
    expect(hex).toHaveValue('#2563eb');
    expect(hex.className).toContain('cp-hex');
  });

  it('commits the input group field on Enter, not per keystroke', () => {
    const onChange = vi.fn();
    render(
      <ColorPicker value="#000000" onChange={onChange} alpha={false}>
        <ColorPickerInputGroup>
          <ColorPickerPopover>
            <ColorPickerTrigger size="sm" />
            <ColorPickerContent />
          </ColorPickerPopover>
          <ColorPickerField appearance="bare" />
        </ColorPickerInputGroup>
      </ColorPicker>,
    );

    const field = screen.getByRole('textbox', { name: 'Hex' });
    expect(field.closest('[data-slot="color-picker-input-group"]')).not.toBeNull();
    fireEvent.change(field, { target: { value: '#ff00aa' } });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith('#ff00aa');
  });

  it('reads any CSS color and always emits hex, whatever the field format', () => {
    const onChange = vi.fn();
    render(<PopoverPicker value="rgb(255, 0, 0)" onChange={onChange} format="rgb" alpha={false} />);

    const field = screen.getByRole('textbox', { name: 'Hex' });
    expect(field).toHaveValue('#ff0000');
    commit(field, 'hsl(120 100% 50%)');
    expect(onChange).toHaveBeenCalledWith('#00ff00');
  });

  it('drops alpha from typed and preset colors when alpha is off', () => {
    const onChange = vi.fn();
    render(<Panel value="#000000" onChange={onChange} alpha={false} content={{ presets: ['#ff000080'], sections: quietTools }} />);

    commit(screen.getByRole('textbox', { name: 'Hex' }), 'rgb(0 0 255 / 0.5)');
    expect(onChange).toHaveBeenLastCalledWith('#0000ff');

    fireEvent.click(screen.getByRole('option', { name: '#ff000080' }));
    expect(onChange).toHaveBeenLastCalledWith('#ff0000');
  });

  it('names each part from a Label, aria-label or aria-labelledby', () => {
    render(
      <>
        <label htmlFor="brand">Brand color</label>
        <ColorPicker value="#2563eb" onChange={vi.fn()} alpha={false}>
          <ColorPickerField id="brand" />
        </ColorPicker>
        <ColorPicker value="#2563eb" onChange={vi.fn()} alpha={false}>
          <ColorPickerPopover>
            <ColorPickerTrigger aria-label="Accent" />
            <ColorPickerContent />
          </ColorPickerPopover>
        </ColorPicker>
        <span id="bg-label">Background</span>
        <Panel aria-labelledby="bg-label" value="#2563eb" onChange={vi.fn()} alpha={false} />
      </>,
    );

    expect(screen.getByRole('textbox', { name: 'Brand color' })).toHaveAttribute('id', 'brand');
    expect(screen.getByRole('button', { name: 'Accent' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Background' }).dataset.slot).toBe('color-picker');
  });

  it('renders the panel in place and pushes recents when focus leaves the picker', () => {
    const onRecentColorsChange = vi.fn();
    render(
      <div>
        <Panel
          value="#2563EB"
          onChange={vi.fn()}
          alpha={false}
          recentColors={[]}
          onRecentColorsChange={onRecentColorsChange}
          content={{ sections: { ...quietTools, ...quietPalette } }}
        />
        <button type="button">outside</button>
      </div>,
    );

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.querySelector('[data-slot="color-picker-content"] [data-slot="color-picker-fields"]')).not.toBeNull();

    const hex = screen.getByRole('textbox', { name: 'Hex' });
    fireEvent.blur(hex, { relatedTarget: screen.getByRole('slider', { name: 'Hue' }) });
    expect(onRecentColorsChange).not.toHaveBeenCalled();
    fireEvent.blur(hex, { relatedTarget: screen.getByRole('button', { name: 'outside' }) });
    expect(onRecentColorsChange).toHaveBeenCalledWith(['#2563eb']);
  });

  it('keeps a partial hex draft while typing and puts the value back on blur', () => {
    const onChange = vi.fn();
    render(<PopoverPicker value="#000000" onChange={onChange} alpha={false} />);

    const hex = screen.getByRole('textbox', { name: 'Hex' });
    fireEvent.change(hex, { target: { value: '#ff' } });
    expect(hex).toHaveValue('#ff');
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.blur(hex);
    expect(hex).toHaveValue('#000000');
  });

  it('switches the field format without emitting a value change', () => {
    const onChange = vi.fn();
    const onFormatChange = vi.fn();
    render(<Panel value="#ffffff" onChange={onChange} onFormatChange={onFormatChange} alpha={false} />);

    fireEvent.click(screen.getByRole('button', { name: 'Format: Hex. Switch format' }));
    expect(onFormatChange).toHaveBeenCalledWith('rgb');
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Format: RGB. Switch format' })).toBeInTheDocument();
  });

  it('edits RGB and HSL channels with full names and emits hex', () => {
    const onSeen = vi.fn();
    render(
      <Controlled
        initial="#ff0000"
        onSeen={onSeen}
        alpha={false}
        format="rgb"
        content={{ sections: { ...quietTools, ...quietPalette } }}
        labels={{ green: 'Yeşil', greenShort: 'Y' }}
      />,
    );

    const green = screen.getByRole('spinbutton', { name: 'Yeşil' });
    expect(green).toHaveValue(0);
    // UI SDK beta.23 commits a channel input on its `change` Event, which its own dev check
    // only allows as Focus/Keyboard events (UI_SDK_MIGRATION.md, open upstream gaps).
    globalThis.__UI_SDK_STRICT__ = false;
    fireEvent.change(green, { target: { value: '255' } });
    globalThis.__UI_SDK_STRICT__ = true;
    expect(onSeen).toHaveBeenLastCalledWith('#ffff00');
    expect(screen.getByTestId('value')).toHaveTextContent('#ffff00');
    expect(screen.getByRole('spinbutton', { name: 'Red' })).toHaveValue(255);
  });

  it('selects a preset color', () => {
    const onChange = vi.fn();
    render(<Panel value="#000000" onChange={onChange} alpha={false} content={{ presets: ['#ff0000', '#00ff00'] }} />);

    const presets = screen.getByRole('listbox', { name: 'Presets' });
    fireEvent.click(within(presets).getByRole('option', { name: '#ff0000' }));
    expect(onChange).toHaveBeenCalledWith('#ff0000');
  });

  it('opens the popover where the content says and fits it to the room on that side', () => {
    render(
      <PopoverPicker
        value="#2563eb"
        onChange={vi.fn()}
        open
        content={{ side: 'left', align: 'end', header: <div>Header</div>, footer: <button type="button">Remove</button> }}
      />,
    );

    const dialog = screen.getByRole('dialog', { name: 'Color' });
    expect(dialog.getAttribute('data-side')).toBe('left');
    expect(dialog.className).toContain('max-h-[min(36rem,var(--available-height))]');
    expect(dialog.closest('[data-slot="color-picker"]')).not.toBeNull();

    const body = dialog.querySelector('[data-slot="scroll-area"]');
    expect(body?.contains(screen.getByRole('slider', { name: 'Hue' }))).toBe(true);
    expect(screen.getByText('Header').closest('[data-slot="color-picker-header"]')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Remove' }).closest('[data-slot="color-picker-footer"]')).not.toBeNull();
    expect(body?.contains(screen.getByText('Header'))).toBe(false);
  });

  it('opens from a custom trigger element', () => {
    render(
      <ColorPicker value="#fde047" onChange={vi.fn()}>
        <ColorPickerPopover>
          <ColorPickerTrigger render={<button type="button">Highlight</button>} />
          <ColorPickerContent />
        </ColorPickerPopover>
      </ColorPicker>,
    );

    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Highlight' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('pushes recents when closing an uncontrolled popover', () => {
    const onRecentColorsChange = vi.fn();
    render(<PopoverPicker value="#123456" onChange={vi.fn()} alpha={false} recentColors={['#abcdef']} onRecentColorsChange={onRecentColorsChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'Color' })); // open
    fireEvent.click(screen.getByRole('button', { name: 'Color' })); // close
    expect(onRecentColorsChange).toHaveBeenCalledWith(['#123456', '#abcdef']);
  });

  it('exposes the saturation/brightness area as one two-axis slider', () => {
    const onChange = vi.fn();
    render(<Panel value="#808080" onChange={onChange} alpha={false} labels={{ area: 'Doygunluk ve parlaklık' }} />);

    const thumb = screen.getByRole('slider', { name: 'Doygunluk ve parlaklık' });
    expect(thumb.closest('[data-slot="color-picker-area"]')).toBeTruthy();

    fireEvent.keyDown(thumb, { key: 'ArrowRight', shiftKey: true });
    expect(emitted(onChange).s).toBeCloseTo(0.1, 2);
    expect(emitted(onChange).v).toBeCloseTo(0.5, 1);
  });

  it('moves the hue slider with the keyboard', () => {
    const onChange = vi.fn();
    render(<Panel value="#ff0000" onChange={onChange} alpha={false} />);

    const hue = screen.getByRole('slider', { name: 'Hue' });
    expect(hue).toHaveAttribute('aria-valuenow', '0');

    fireEvent.keyDown(hue, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenCalledWith('#ff0400');
  });

  it('keeps the hue of a grey while its hue slider moves', () => {
    render(<Controlled initial="#808080" alpha={false} />);

    const hue = screen.getByRole('slider', { name: 'Hue' });
    fireEvent.keyDown(hue, { key: 'PageUp' });
    const kept = Number(hue.getAttribute('aria-valuenow'));
    expect(kept).not.toBe(0);

    fireEvent.keyDown(screen.getByRole('slider', { name: 'Saturation and brightness' }), {
      key: 'ArrowRight',
      shiftKey: true,
    });
    const value = parseHsva(screen.getByTestId('value').textContent ?? '');
    expect(value?.h).toBeCloseTo(kept, -1);
  });

  it('shows the contrast ratio, curve, and radio settings', () => {
    render(
      <Panel
        value="#416684"
        onChange={vi.fn()}
        alpha={false}
        labels={{ contrast: 'Contrast ratio' }}
        content={{ contrastAgainst: '#ffffff', contrastCategory: 'normal-text', contrastLevel: 'AA' }}
      />,
    );

    expect(screen.getByRole('group', { name: 'Contrast ratio' })).toBeInTheDocument();
    expect(document.querySelector('[data-slot="color-picker-aa-curve"]')).toBeTruthy();
    expect(document.querySelector('[aria-live="polite"]')?.textContent).toMatch(
      /^\u2066\d+\.\d\d : 1\u2069, (Passes|Fails) AA$/u,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Contrast settings' }));
    expect(screen.getByRole('menuitemradio', { name: 'Normal text' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('menuitemradio', { name: 'Large text' })).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByRole('menuitemradio', { name: 'Graphics' })).toBeInTheDocument();
    expect(screen.getByRole('menuitemradio', { name: 'AA · Essential (\u20664.5 : 1\u2069)' })).toBeInTheDocument();
    expect(screen.getByRole('menuitemradio', { name: 'AAA · Highest (\u20667 : 1\u2069)' })).toBeInTheDocument();
  });

  it('notifies controlled contrast handlers when settings change', () => {
    const onContrastCategoryChange = vi.fn();
    const onContrastLevelChange = vi.fn();
    render(
      <Panel
        value="#416684"
        onChange={vi.fn()}
        alpha={false}
        content={{
          contrastAgainst: '#ffffff',
          contrastCategory: 'normal-text',
          onContrastCategoryChange,
          contrastLevel: 'AA',
          onContrastLevelChange,
        }}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Contrast settings' }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: /AAA · Highest/ }));
    expect(onContrastLevelChange).toHaveBeenCalledWith('AAA');
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Large text' }));
    expect(onContrastCategoryChange).toHaveBeenCalledWith('large-text');
  });

  it('disables AAA for graphics and falls back to the AA badge', () => {
    render(
      <Panel
        value="#416684"
        onChange={vi.fn()}
        alpha={false}
        content={{ contrastAgainst: '#ffffff', contrastCategory: 'graphics', contrastLevel: 'AAA' }}
      />,
    );

    expect(screen.getByText('AA')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Contrast settings' }));
    expect(screen.getByRole('menuitemradio', { name: /AAA · Highest/ })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('menuitemradio', { name: /AA · Essential/ })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByText('Text only')).toBeInTheDocument();
  });

  it('resolves the auto category from the described content', () => {
    render(
      <Panel
        value="#416684"
        onChange={vi.fn()}
        alpha={false}
        content={{
          contrastAgainst: '#ffffff',
          contrastCategory: 'auto',
          contrastContent: { type: 'text', fontSizePx: 14 },
          contrastLevel: 'AA',
        }}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Contrast settings' }));
    expect(screen.getByRole('menuitemradio', { name: /AAA · Highest/ })).not.toHaveAttribute('aria-disabled', 'true');
    expect(screen.queryByText('Text only')).toBeNull();
  });

  it('does not emit while disabled', () => {
    const onChange = vi.fn();
    render(<Panel value="#000000" onChange={onChange} alpha={false} disabled />);

    fireEvent.keyDown(screen.getByRole('slider', { name: 'Hue' }), { key: 'ArrowRight' });
    fireEvent.click(screen.getByRole('button', { name: 'Random color' }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('emits a new color from the random control', () => {
    const onChange = vi.fn();
    render(<Panel value="#000000" onChange={onChange} alpha={false} content={{ sections: { eyedropper: false } }} />);

    fireEvent.click(screen.getByRole('button', { name: 'Random color' }));
    expect(onChange.mock.calls[0]?.[0]).toMatch(/^#[0-9a-f]{6}$/);
    expect(onChange.mock.calls[0]?.[0]).not.toBe('#000000');
  });

  it('disables the contrast menu with the rest of the picker', () => {
    render(<Panel value="#123456" disabled onChange={vi.fn()} content={{ contrastAgainst: '#fff' }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Contrast settings' }));
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('saves the new field value when leaving the picker commits the edit', () => {
    const save = vi.fn();
    render(<Controlled initial="#123456" onRecentColorsChange={save} />);
    const input = screen.getByRole('textbox', { name: 'Hex' });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '#112233' } });
    fireEvent.blur(input);
    expect(screen.getByTestId('value')).toHaveTextContent('#112233');
    expect(save).toHaveBeenLastCalledWith(['#112233']);
  });

  it('does not save a disabled or invalid value to recents', () => {
    const save = vi.fn();
    const props = { onChange: vi.fn(), onRecentColorsChange: save };
    const { rerender } = render(<Panel value="#abc" disabled {...props} />);
    fireEvent.blur(screen.getByRole('textbox', { name: 'Hex' }));
    rerender(<Panel value="#invalid" {...props} />);
    fireEvent.blur(screen.getByRole('textbox', { name: 'Hex' }));
    expect(save).not.toHaveBeenCalled();
  });

  it('does not claim a contrast ratio on a translucent background', () => {
    render(<Panel value="#123456" onChange={vi.fn()} content={{ contrastAgainst: '#fff8' }} />);
    expect(screen.queryByRole('group', { name: 'Contrast' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Random accessible color' })).toBeNull();
  });

  it('does not offer an impossible safe color at the current opacity', () => {
    const onChange = vi.fn();
    render(<Panel value="#12345633" onChange={onChange} content={{ contrastAgainst: 'white' }} />);
    const tool = screen.getByRole('button', { name: 'Random accessible color' });
    fireEvent.click(tool);
    expect(onChange).not.toHaveBeenCalled();
    expect(tool).toBeDisabled();
    expect(screen.getByText(/No color meets/)).toBeVisible();
  });

  it('preserves opacity when the alpha controls alone are hidden', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    const onChange = vi.fn();
    render(<Panel value="#12345680" onChange={onChange} content={{ sections: { alpha: false } }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Copy color' }));
    expect(writeText).toHaveBeenCalledWith('#12345680');
    await screen.findByRole('button', { name: 'Copied' });
    fireEvent.click(screen.getByRole('button', { name: 'Random color' }));
    expect(onChange.mock.lastCall?.[0]).toMatch(/80$/);
  });

  it('matches equivalent stored CSS colors and keeps one swatch per color', () => {
    const update = vi.fn();
    render(<Panel value="#ff0000" onChange={vi.fn()} favoriteColors={['red', '#F00']} onFavoriteColorsChange={update} />);
    const list = screen.getByRole('listbox', { name: 'Favorites' });
    expect(within(list).getAllByRole('option')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Remove from favorites' }));
    expect(update).toHaveBeenCalledWith([]);
  });

  it('shows contrast-safe random only when contrastAgainst is set', () => {
    const props = { value: '#416684', onChange: vi.fn(), alpha: false };
    const { rerender } = render(<Panel {...props} content={{ sections: { eyedropper: false } }} />);
    expect(screen.queryByRole('button', { name: 'Random accessible color' })).toBeNull();

    rerender(<Panel {...props} content={{ sections: { eyedropper: false }, contrastAgainst: '#ffffff' }} />);
    expect(screen.getByRole('button', { name: 'Random accessible color' })).toBeInTheDocument();
  });

  it('cleans up the fallback input when clipboard access and copying both fail', async () => {
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
    try {
      render(<Panel value="#123456" onChange={vi.fn()} />);
      const copy = screen.getByRole('button', { name: 'Copy color' });
      copy.focus();
      await act(async () => {
        fireEvent.click(copy);
        await Promise.resolve(); // Flush the clipboard promise before asserting focus.
      });
      expect(document.querySelector('textarea')).toBeNull();
      expect(copy).toHaveFocus();
      expect(screen.queryByRole('button', { name: 'Copied' })).toBeNull();
    } finally {
      if (original) Object.defineProperty(navigator, 'clipboard', original);
      else Reflect.deleteProperty(navigator, 'clipboard');
    }
  });

  it('copies the current color in the field format', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });

    render(<Panel value="#2563eb" onChange={vi.fn()} alpha={false} format="rgb" content={{ sections: { eyedropper: false, random: false } }} />);

    fireEvent.click(screen.getByRole('button', { name: 'Copy color' }));
    expect(writeText).toHaveBeenCalledWith('rgb(37 99 235)');
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeInTheDocument();
  });

  it('emits 8-digit hex while translucent and 6-digit once opaque', () => {
    const onSeen = vi.fn();
    render(<Controlled initial="#2563eb80" onSeen={onSeen} content={{ sections: { ...quietTools, ...quietPalette, fields: false } }} />);

    const opacity = screen.getByRole('slider', { name: 'Opacity' });
    fireEvent.keyDown(opacity, { key: 'Home' });
    expect(onSeen).toHaveBeenLastCalledWith('#2563eb00');
    fireEvent.keyDown(opacity, { key: 'End' });
    expect(onSeen).toHaveBeenLastCalledWith('#2563eb');
  });

  it('shows dual text and icon preview samples on the contrast surface', () => {
    render(
      <Panel
        value="#2563eb"
        onChange={vi.fn()}
        alpha={false}
        content={{ sections: { ...quietTools, harmony: false, tintsShades: false }, contrastAgainst: '#ffffff' }}
      />,
    );

    const preview = screen.getByRole('group', { name: 'Live preview' });
    expect(preview.style.backgroundImage).toContain('rgb(255, 255, 255)');
    expect(within(preview).getByRole('img', { name: 'Text sample' })).toBeInTheDocument();
    expect(within(preview).getByRole('img', { name: 'Icon sample' })).toBeInTheDocument();
  });

  it('hides sections via the sections config and the alpha slider without alpha', () => {
    const { rerender } = render(
      <Panel value="#2563eb" onChange={vi.fn()} content={{ sections: { area: false, fields: false, ...quietPalette, ...quietTools } }} />,
    );

    expect(document.querySelector('[data-slot="color-picker-area"]')).toBeNull();
    expect(document.querySelector('[data-slot="color-picker-dual-preview"]')).toBeNull();
    expect(screen.queryByRole('button', { name: /Switch format/ })).toBeNull();
    expect(screen.getByRole('img', { name: 'Selected color: #2563eb' })).toBeInTheDocument();
    expect(screen.getByRole('slider', { name: 'Opacity' })).toBeInTheDocument();

    rerender(<Panel value="#2563eb" onChange={vi.fn()} alpha={false} content={{ sections: { alpha: true } }} />);
    expect(screen.queryByRole('slider', { name: 'Opacity' })).toBeNull();
  });

  it('switches harmony modes in a toggle group with full names', () => {
    const onChange = vi.fn();
    render(<Panel value="#ff0000" onChange={onChange} alpha={false} content={{ sections: quietTools }} />);

    const modes = screen.getByRole('group', { name: 'Harmony' });
    const complementary = within(modes).getByRole('button', { name: 'Complementary, Comp' });
    expect(complementary).toHaveAttribute('aria-pressed', 'true');
    expect(complementary).toHaveTextContent('Comp');

    fireEvent.click(within(modes).getByRole('button', { name: 'Triad' }));
    const swatches = screen.getByRole('listbox', { name: 'Harmony: Triad' });
    fireEvent.click(within(swatches).getByRole('option', { name: '#00ff00' }));
    expect(onChange).toHaveBeenCalledWith('#00ff00');
    expect(document.querySelector('[data-slot="color-picker-tints"]')).toBeTruthy();
  });

  it('labels unlabeled preset groups by index and selects from a labeled one', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <Panel
        value="#000000"
        onChange={onChange}
        alpha={false}
        content={{
          sections: quietPalette,
          presets: [
            { label: 'Brand', colors: ['#112233'] },
            { label: 'Status', colors: ['#ff0000'] },
          ],
        }}
      />,
    );

    fireEvent.click(within(screen.getByRole('listbox', { name: 'Status' })).getByRole('option', { name: '#ff0000' }));
    expect(onChange).toHaveBeenCalledWith('#ff0000');

    rerender(
      <Panel
        value="#000000"
        onChange={onChange}
        alpha={false}
        content={{
          sections: quietPalette,
          presets: [
            { label: '', colors: ['#112233'] },
            { label: '', colors: ['#ff0000'] },
          ],
        }}
      />,
    );
    expect(screen.getByRole('listbox', { name: 'Presets 2' })).toBeInTheDocument();
  });

  it('toggles favorites through the star control and marks the current one', () => {
    const onFavoriteColorsChange = vi.fn();
    const props = {
      value: '#ABCDEF',
      onChange: vi.fn(),
      alpha: false,
      onFavoriteColorsChange,
      content: { sections: { ...quietTools, ...quietPalette } },
    };
    const { rerender } = render(<Panel {...props} favoriteColors={[]} />);

    fireEvent.click(screen.getByRole('button', { name: 'Add to favorites' }));
    expect(onFavoriteColorsChange).toHaveBeenCalledWith(['#abcdef']);

    rerender(<Panel {...props} favoriteColors={['#abcdef']} />);
    const favorites = screen.getByRole('listbox', { name: 'Favorites' });
    expect(within(favorites).getByRole('option', { name: '#abcdef' })).toHaveAttribute('aria-selected', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Remove from favorites' }));
    expect(onFavoriteColorsChange).toHaveBeenLastCalledWith([]);
  });

  it('applies EyeDropper results when available and hides the tool otherwise', async () => {
    const onChange = vi.fn();
    const content = { sections: { random: false, copy: false, ...quietPalette } };
    const { unmount } = render(<Panel value="#000000" onChange={onChange} alpha={false} content={content} />);
    expect(screen.getByRole('button', { name: 'Eyedropper', hidden: true })).toHaveAttribute('data-unsupported');
    unmount();

    class MockEyeDropper {
      open = vi.fn().mockResolvedValue({ sRGBHex: '#00ffaa' });
    }
    Object.defineProperty(window, 'EyeDropper', { configurable: true, value: MockEyeDropper });

    render(<Panel value="#000000" onChange={onChange} alpha={false} content={content} />);
    try {
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Eyedropper' }));
        await Promise.resolve(); // Resolve the mock EyeDropper inside act.
      });
      expect(onChange).toHaveBeenCalledWith('#00ffaa');
    } finally {
      Reflect.deleteProperty(window, 'EyeDropper');
    }
  });

  it('has no serious axe violations in the open popover and the panel in the page', async () => {
    const { unmount } = render(
      <PopoverPicker
        value="#2563eb"
        onChange={vi.fn()}
        open
        recentColors={['#123456']}
        favoriteColors={['#abcdef']}
        onFavoriteColorsChange={vi.fn()}
        content={{ contrastAgainst: '#ffffff', presets: ['#ff0000', '#00ff00'] }}
      />,
    );
    await expectNoSeriousViolations(document.body);
    unmount();

    const inline = render(<Panel value="#2563eb" onChange={vi.fn()} format="hsl" aria-label="Brand color" />);
    await expectNoSeriousViolations(inline.container);
  });
});
