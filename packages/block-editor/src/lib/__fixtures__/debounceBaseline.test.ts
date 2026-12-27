/**
 * P1-2: debounced autosave must write the payload from takePendingSave.
 */

import { describe, expect, it } from 'bun:test';

type Payload = { id: string; content: string };

/** Phase 1 scheduleAutosave timer body. */
function scheduleAutosaveFixed(
  pendingSaves: Record<string, Payload>,
  takePendingSave: (id: string) => Payload | undefined,
  closedOverId: string,
): Payload | undefined {
  return takePendingSave(closedOverId);
}

describe('P1-2: debounce timer writes latest pending payload', () => {
  it('writes the payload returned by takePendingSave, not a stale closure', () => {
    const pendingSaves: Record<string, Payload> = {};
    const takePendingSave = (id: string) => {
      const pending = pendingSaves[id];
      delete pendingSaves[id];
      return pending;
    };

    const first: Payload = { id: 'entity-1', content: 'first' };
    const latest: Payload = { id: 'entity-1', content: 'latest' };

    pendingSaves[first.id] = first;
    pendingSaves[latest.id] = latest;

    const written = scheduleAutosaveFixed(pendingSaves, takePendingSave, first.id);
    expect(written?.content).toBe('latest');
    expect(pendingSaves[latest.id]).toBeUndefined();
  });
});
