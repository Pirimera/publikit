/** Shift the visible window by whole days when a drag sits against the scroll edge. */
export function windowPanDelta(input: {
  clientX: number;
  viewport: Pick<HTMLElement, 'scrollLeft' | 'scrollWidth' | 'clientWidth' | 'getBoundingClientRect'>;
  edgePx?: number;
  rtl?: boolean;
}): number {
  const edge = input.edgePx ?? 40;
  const rect = input.viewport.getBoundingClientRect();
  const { scrollLeft, scrollWidth, clientWidth } = input.viewport;
  const maxScroll = Math.max(0, scrollWidth - clientWidth);
  const left = input.clientX <= rect.left + edge;
  const right = input.clientX >= rect.right - edge;
  const offset = input.rtl ? -scrollLeft : scrollLeft;
  if ((input.rtl ? right : left) && offset <= 1) return -1;
  if ((input.rtl ? left : right) && offset >= maxScroll - 1) return 1;
  return 0;
}
