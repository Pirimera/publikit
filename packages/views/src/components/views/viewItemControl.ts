/**
 * The control that selects the item with `id` in a view: views mark each item's
 * wrapper (or table row) with `data-view-item`. Look first for `data-view-control`, then the row's grid cell,
 * else the wrapper itself when it is the control, else the first focusable inside.
 * For moving focus to an item: after closing its detail, or for j / k in a list.
 */
export function findViewItemControl(id: string, root: ParentNode = document): HTMLElement | null {
  const wrapper = root.querySelector<HTMLElement>(`[data-view-item="${CSS.escape(id)}"]`);
  if (!wrapper) return null;
  return itemControlIn(wrapper);
}

export function itemControlIn(wrapper: HTMLElement): HTMLElement | null {
  const primary = wrapper.querySelector<HTMLElement>('[data-view-control]');
  if (primary) return primary;
  if (wrapper.matches('[role="row"]')) {
    // The grid has one Tab stop. Other rows still accept programmatic focus.
    const cell = wrapper.querySelector<HTMLElement>(':scope > [role="gridcell"][tabindex="0"]')
      ?? wrapper.querySelector<HTMLElement>(':scope > [role="gridcell"][tabindex]');
    if (cell) return cell;
  }
  if (wrapper.hasAttribute('tabindex')) return wrapper;
  return wrapper.querySelector<HTMLElement>('button, a[href], [tabindex]:not([tabindex="-1"])');
}
