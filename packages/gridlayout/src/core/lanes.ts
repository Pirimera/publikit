import type { GridLayoutBox } from './types';

type Span = { start: number; end: number };

/**
 * The cells taken so far, as spans along `axis`: one lane for each column when
 * items move along `y`, for each row along `x`. Spans that touch become one,
 * and items arrive nearly in order, so a look at a lane ends after a step or two.
 */
export function createLanes(axis: 'x' | 'y') {
  const [size, cross, crossSize] = axis === 'y' ? (['h', 'x', 'w'] as const) : (['w', 'y', 'h'] as const);
  const lanes = new Map<number, Span[]>();

  return {
    add(box: GridLayoutBox): void {
      const from = box[cross];
      for (let at = from; at < from + box[crossSize]; at++) {
        let lane = lanes.get(at);
        if (!lane) lanes.set(at, (lane = []));
        const span = { start: box[axis], end: box[axis] + box[size] };
        let index = lane.length;
        while (index > 0 && lane[index - 1].end >= span.start) index--;
        let last = index;
        while (last < lane.length && lane[last].start <= span.end) {
          span.start = Math.min(span.start, lane[last].start);
          span.end = Math.max(span.end, lane[last].end);
          last++;
        }
        lane.splice(index, last - index, span);
      }
    },

    /**
     * What a box meets where it is. `past` is the first place beyond what it
     * lies on, or `null` when it is free. `back` is how far back it could go.
     */
    look(box: GridLayoutBox): { past: number | null; back: number } {
      const start = box[axis];
      const end = start + box[size];
      const from = box[cross];
      let past: number | null = null;
      let back = 0;
      for (let at = from; at < from + box[crossSize]; at++) {
        const lane = lanes.get(at);
        if (!lane) continue;
        let index = lane.length - 1;
        while (index >= 0 && lane[index].start >= end) index--;
        if (index < 0) continue;
        const span = lane[index];
        if (span.end > start) past = Math.max(past ?? 0, span.end);
        else back = Math.max(back, span.end);
      }
      return { past, back };
    },
  };
}
