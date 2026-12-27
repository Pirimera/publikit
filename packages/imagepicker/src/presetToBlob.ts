const PRESET_SIZE = 256;

/**
 * Rasterises a bundled preset SVG (or any image URL) to a PNG blob so a picked
 * preset can be stored like an upload instead of as a bundle asset path.
 */
export async function presetToBlob(url: string, signal?: AbortSignal): Promise<Blob> {
  const image = new Image();
  image.decoding = 'async';
  signal?.throwIfAborted();
  image.crossOrigin = 'anonymous';
  const abort = () => image.removeAttribute('src');
  signal?.addEventListener('abort', abort, { once: true });
  try {
    image.src = url;
    await image.decode();
    signal?.throwIfAborted();
  } finally {
    signal?.removeEventListener('abort', abort);
  }

  const canvas = document.createElement('canvas');
  canvas.width = PRESET_SIZE;
  canvas.height = PRESET_SIZE;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D context unavailable');
  // Match the tile's object-cover preview without stretching non-square artwork.
  const { naturalWidth: width, naturalHeight: height } = image;
  const side = Math.min(width, height);
  context.drawImage(image, (width - side) / 2, (height - side) / 2, side, side, 0, 0, PRESET_SIZE, PRESET_SIZE);

  const result = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Preset rasterisation failed'))),
      'image/png',
    );
  });
  signal?.throwIfAborted();
  return result;
}
