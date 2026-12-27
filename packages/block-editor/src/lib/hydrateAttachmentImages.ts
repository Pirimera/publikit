import type { ResolveAttachmentUrl } from '../editor/extensions/AttachmentImage';

/**
 * Fill `<img data-attachment-id>` elements inside static HTML from
 * {@link renderBlockEditorHtml} with host URLs. Retries once per image when a
 * URL fails to load (host URLs may expire). Returns a cleanup function.
 */
export function hydrateAttachmentImages(
  root: ParentNode,
  resolveAttachmentUrl: ResolveAttachmentUrl,
): () => void {
  let cancelled = false;
  const cleanups: Array<() => void> = [];

  root.querySelectorAll<HTMLImageElement>('img[data-attachment-id]').forEach((img) => {
    const attachmentId = img.dataset.attachmentId;
    if (!attachmentId) return;
    let retried = false;
    const load = (refresh = false) => {
      void resolveAttachmentUrl(attachmentId, refresh ? { refresh } : undefined).then((url) => {
        if (!cancelled && url) img.src = url;
      });
    };
    const onError = () => {
      if (retried) return;
      retried = true;
      load(true);
    };
    img.addEventListener('error', onError);
    cleanups.push(() => img.removeEventListener('error', onError));
    load();
  });

  return () => {
    cancelled = true;
    cleanups.forEach((cleanup) => cleanup());
  };
}
