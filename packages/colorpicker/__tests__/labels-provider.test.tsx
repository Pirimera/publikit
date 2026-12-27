import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'bun:test';
import { ColorPicker, ColorPickerContent, ColorPickerLabelsProvider, ColorPickerPopover, ColorPickerTrigger } from '../src';

function SwatchPicker({ labels }: { labels?: { swatch: string } }) {
  return (
    <ColorPicker value="#2563eb" onChange={vi.fn()} alpha={false} labels={labels}>
      <ColorPickerPopover>
        <ColorPickerTrigger />
        <ColorPickerContent />
      </ColorPickerPopover>
    </ColorPicker>
  );
}

describe('ColorPickerLabelsProvider', () => {
  it('names pickers below it and leaves untranslated keys in English', () => {
    render(
      <ColorPickerLabelsProvider labels={{ swatch: 'Renk' }}>
        <ColorPicker value="#2563eb" onChange={vi.fn()} alpha={false}>
          <ColorPickerContent />
        </ColorPicker>
        <SwatchPicker />
      </ColorPickerLabelsProvider>,
    );
    expect(screen.getByRole('button', { name: 'Renk' })).toBeInTheDocument();
    expect(screen.getAllByText('Hex').length).toBeGreaterThan(0);
  });

  it("lets a picker's own labels win", () => {
    render(
      <ColorPickerLabelsProvider labels={{ swatch: 'Renk' }}>
        <SwatchPicker labels={{ swatch: 'Marka rengi' }} />
      </ColorPickerLabelsProvider>,
    );
    expect(screen.getByRole('button', { name: 'Marka rengi' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Renk' })).not.toBeInTheDocument();
  });
});
