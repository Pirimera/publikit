/**
 * Slides items from where they were to the cell they got. CSS can't animate
 * a grid placement, so each item starts with a transform back to its old
 * place. Call `capture` before a change; it plays once the change rendered.
 */
export function createGlide(items: () => Iterable<{ key: string; el: HTMLElement }>) {
  let places = new Map<HTMLElement, { left: number; top: number }>();
  let frame: number | undefined;

  function play(skip: () => string | null) {
    frame = undefined;
    const from = places;
    places = new Map();
    for (const { key, el } of items()) {
      const old = from.get(el);
      if (!old || key === skip()) continue;
      const x = old.left - el.offsetLeft;
      const y = old.top - el.offsetTop;
      if (Math.abs(x) < 1 && Math.abs(y) < 1) continue;
      el.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], {
        duration: 160,
        easing: 'ease-out',
      });
    }
  }

  return {
    /** Remembers where items are. `dragged` is at an offset from its cell; `skip` names one that follows the pointer. */
    capture(skip: () => string | null, dragged?: { key: string; x: number; y: number }) {
      if (frame !== undefined) return;
      let view: (Window & typeof globalThis) | null | undefined;
      for (const { key, el } of items()) {
        view ??= el.ownerDocument.defaultView;
        // No animations here, like in a test, or none wanted.
        if (!view || typeof el.animate !== 'function') return;
        if (view.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
        const moving = view.getComputedStyle(el).transform;
        const shift = moving && moving !== 'none' ? new view.DOMMatrixReadOnly(moving) : undefined;
        const offset = dragged?.key === key ? dragged : { x: shift?.m41 ?? 0, y: shift?.m42 ?? 0 };
        places.set(el, { left: el.offsetLeft + offset.x, top: el.offsetTop + offset.y });
      }
      if (view) {
        frame = view.requestAnimationFrame(() => play(skip));
      }
    },
    stop() {
      if (frame !== undefined) globalThis.cancelAnimationFrame?.(frame);
      frame = undefined;
      places = new Map();
    },
  };
}
