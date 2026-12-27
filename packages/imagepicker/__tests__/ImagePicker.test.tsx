import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { act, cleanup, fireEvent, render, renderHook, screen, within } from '@testing-library/react';
import axe from 'axe-core';
import {
  ImagePicker,
  ImagePickerContent,
  ImagePickerLabelsProvider,
  useImagePickerData,
  useImagePickerLabels,
  ImagePickerTrigger,
  type ImagePickerPreset,
} from '../src';

beforeEach(() => {
  Object.defineProperty(HTMLImageElement.prototype, 'decode', { configurable: true, value: () => Promise.resolve() });
  HTMLCanvasElement.prototype.getContext = vi.fn(() => ({ drawImage: vi.fn() })) as never;
  HTMLCanvasElement.prototype.toBlob = vi.fn(function (this: HTMLCanvasElement, cb: BlobCallback) {
    cb(new Blob(['png'], { type: 'image/png' }));
  }) as never;
});

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

async function expectNoSeriousViolations(container: HTMLElement) {
  const results = await axe.run(container, { rules: { region: { enabled: false } } });
  expect(results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
}

const PRESETS: ImagePickerPreset[] = [
  { id: 'a', url: 'https://example.com/a.svg', label: 'Alpha' },
  { id: 'b', url: 'https://example.com/b.svg', label: 'Beta' },
];

const labels = {
  changeTitle: 'Change photo',
  chooseTitle: 'Choose photo',
  cropTitle: 'Crop',
  uploadLabel: 'Upload a photo',
  removeLabel: 'Remove photo',
  presetsTab: 'Presets',
  uploadTab: 'Upload',
  presets: 'Preset images',
  chooseFile: 'Choose file',
  dropHint: 'Or drop an image here',
  apply: 'Apply',
  back: 'Back',
};

describe('ImagePicker', () => {
  it('opens the dialog from the default trigger', async () => {
    render(
      <ImagePicker
        config={{ shape: 'circle', aspectRatio: 1 }}
        value={null}
        onChange={vi.fn()}
        onUpload={vi.fn()}
        initials="AB"
        labels={labels}
        features={{ presets: false }}
      />,
    );
    expect(screen.getByText('AB')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Change photo AB' }));
    await act(settle);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Upload a photo')).toBeInTheDocument();
    expect(screen.getByText('Or drop an image here')).toBeInTheDocument();
  });

  it('lists presets in a listbox and confirms a pick', async () => {
    const onChange = vi.fn();
    const onUpload = vi.fn().mockResolvedValue('https://cdn.example/a.png');
    render(
      <ImagePicker
        config={{ shape: 'circle', aspectRatio: 1 }}
        presets={PRESETS}
        value={null}
        onChange={onChange}
        onUpload={onUpload}
        labels={labels}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Change photo' }));
    await act(settle);
    const list = screen.getByRole('listbox', { name: 'Preset images' });
    expect(within(list).getAllByRole('option')).toHaveLength(2);
    fireEvent.click(within(list).getByRole('option', { name: 'Alpha' }));
    await act(settle);
    await act(settle);
    expect(onUpload).toHaveBeenCalled();
    expect(onChange).toHaveBeenCalledWith('https://cdn.example/a.png');
  });

  it('supports a custom layout without a default trigger', async () => {
    render(
      <ImagePicker
        open
        onOpenChange={vi.fn()}
        config={{ shape: 'rounded', aspectRatio: 1 }}
        value={null}
        onChange={vi.fn()}
        onUpload={vi.fn()}
        labels={labels}
        features={{ presets: false }}
      >
        <ImagePickerContent title="Add cover" />
      </ImagePicker>,
    );
    await act(settle);
    expect(screen.getByRole('dialog', { name: 'Add cover' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Change photo' })).not.toBeInTheDocument();
  });

  it.each(['close', 'disable', 'unmount'])('discards a late upload after %s', async (action) => {
    let finish!: (url: string) => void;
    const upload = vi.fn((_blob: Blob, _signal?: AbortSignal) => new Promise<string>(resolve => { finish = resolve; }));
    const onChange = vi.fn();
    const onOpenChange = vi.fn();
    const tree = (open: boolean, disabled = false) => (
      <ImagePicker config={{ shape: 'circle' }} value={null} presets={PRESETS} onUpload={upload}
        open={open} disabled={disabled} onChange={onChange} onOpenChange={onOpenChange} />
    );
    const view = render(tree(true));
    await act(settle);
    fireEvent.click(screen.getByRole('option', { name: 'Alpha' }));
    await act(settle);
    expect(upload).toHaveBeenCalledTimes(1);
    if (action === 'unmount') view.unmount();
    else if (action === 'disable') view.rerender(tree(true, true));
    else { view.rerender(tree(false)); view.rerender(tree(true)); }
    await act(async () => { finish('late.png'); await settle(); });
    expect(onChange).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(upload.mock.calls[0][1]?.aborted).toBe(true);
  });

  it('serializes preset presses, reports failure and allows a retry', async () => {
    let finish!: () => void;
    const upload = vi.fn().mockImplementationOnce(() => new Promise(resolve => { finish = () => resolve(null); }))
      .mockResolvedValue('new.png');
    const onChange = vi.fn();
    const onError = vi.fn();
    const onOpenChange = vi.fn();
    render(<ImagePicker config={{ shape: 'circle' }} value="old" presets={PRESETS} onUpload={upload}
      open onChange={onChange} onError={onError} onOpenChange={onOpenChange} />);
    await act(settle);
    fireEvent.click(screen.getByRole('option', { name: 'Alpha' }));
    fireEvent.click(screen.getByRole('option', { name: 'Beta' }));
    await act(settle);
    expect(upload).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Remove image' })).toBeDisabled();
    await act(async () => { finish(); await settle(); });
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith('Failed to upload image');
    fireEvent.click(screen.getByRole('option', { name: 'Beta' }));
    await act(settle);
    expect(onChange).toHaveBeenCalledWith('new.png');
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('blocks a controlled disabled picker including a trigger override', async () => {
    const upload = vi.fn();
    const onChange = vi.fn();
    render(<ImagePicker config={{ shape: 'circle' }} value="old" presets={PRESETS} onUpload={upload}
      open disabled onChange={onChange}>
      <ImagePickerTrigger disabled={false} />
      <ImagePickerContent />
    </ImagePicker>);
    await act(settle);
    fireEvent.click(screen.getByRole('option', { name: 'Alpha' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove image' }));
    await act(settle);
    expect(upload).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Change image', hidden: true })).toBeDisabled();
  });

  it('never releases a host preview when a preset cannot be decoded', async () => {
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    Object.defineProperty(HTMLImageElement.prototype, 'decode', { configurable: true, value: () => Promise.reject(new Error('decode')) });
    const changed = vi.fn();
    const closed = vi.fn();
    const error = vi.fn();
    render(<ImagePicker config={{ shape: 'rounded' }} mode="onboarding" open presets={PRESETS}
      value={{ type: 'custom', url: 'blob:original' }} onChange={changed} onOpenChange={closed} onError={error} />);
    await act(settle);
    fireEvent.click(screen.getByRole('option', { name: 'Alpha' }));
    await act(settle);
    expect(revoke).not.toHaveBeenCalled();
    expect(closed).not.toHaveBeenCalled();
    expect(changed).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledTimes(1);
  });

  it('keeps the onboarding preview until the owning form replaces or releases it', () => {
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const { result, unmount } = renderHook(() => useImagePickerData());
    act(() => result.current[1]({ type: 'custom', url: 'blob:one' }));
    expect(revoke).not.toHaveBeenCalled();
    act(() => result.current[1]({ type: 'custom', url: 'blob:two' }));
    expect(revoke).toHaveBeenCalledWith('blob:one');
    act(() => result.current[1](null));
    expect(revoke).toHaveBeenCalledWith('blob:two');
    act(() => result.current[1]({ type: 'custom', url: 'blob:three' }));
    unmount();
    expect(revoke).toHaveBeenCalledWith('blob:three');
    expect(revoke).toHaveBeenCalledTimes(3);
  });

  it('releases a rejected preview and keeps the dialog open', async () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:unaccepted');
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const closed = vi.fn();
    render(<ImagePicker config={{ shape: 'rounded' }} mode="onboarding" open presets={PRESETS}
      value={null} onChange={() => Promise.reject(new Error('rejected'))} onOpenChange={closed} />);
    await act(settle);
    fireEvent.click(screen.getByRole('option', { name: 'Alpha' }));
    await act(settle);
    expect(revoke).toHaveBeenCalledWith('blob:unaccepted');
    expect(closed).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Failed to process image');
  });

  it('inherits translations from outer providers and local overrides', () => {
    const { result } = renderHook(() => useImagePickerLabels({ back: 'Geri' }), {
      wrapper: ({ children }) => <ImagePickerLabelsProvider labels={{ apply: 'Uygula' }}>
        <ImagePickerLabelsProvider labels={{ chooseTitle: 'Seç' }}>{children}</ImagePickerLabelsProvider>
      </ImagePickerLabelsProvider>,
    });
    expect(result.current).toMatchObject({ apply: 'Uygula', chooseTitle: 'Seç', back: 'Geri' });
  });

  it('throws when a part is used outside the root', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<ImagePickerTrigger />)).toThrow(
      '<ImagePickerTrigger> must be used inside <ImagePicker>.',
    );
    vi.restoreAllMocks();
  });

  it('has no serious axe violations with the dialog open', async () => {
    const { container } = render(
      <ImagePicker
        open
        onOpenChange={vi.fn()}
        config={{ shape: 'circle', aspectRatio: 1 }}
        presets={PRESETS}
        value={PRESETS[0].url}
        onChange={vi.fn()}
        onUpload={vi.fn()}
        labels={labels}
      >
        <ImagePickerTrigger initials="AB" />
        <ImagePickerContent />
      </ImagePicker>,
    );
    await act(settle);
    await expectNoSeriousViolations(container);
  });
});
