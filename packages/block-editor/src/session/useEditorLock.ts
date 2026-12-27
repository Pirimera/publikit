/**
 * Advisory lock acquire/release for a single entity session.
 */

import { useEffect, useRef, useState } from 'react';
import { useEntityAdapter } from '../host/BlockEditorRootContext';

export interface UseEditorLockOptions {
  entityId: string | undefined;
  /** Only lock in non-collaborative mode. */
  shouldLock: boolean;
  enabled?: boolean;
  waitForSave: () => Promise<boolean> | null;
}

export function useEditorLock({
  entityId,
  shouldLock,
  enabled = true,
  waitForSave,
}: UseEditorLockOptions) {
  const adapter = useEntityAdapter();
  const [lockedEntityId, setLockedEntityId] = useState<string | null>(null);
  const queue = useRef(Promise.resolve());
  const releaseRef = useRef<() => Promise<void>>(() => Promise.resolve());

  useEffect(() => {
    if (!enabled || !entityId || !shouldLock || !adapter.lock) return;
    let cancelled = false;
    let acquired = false;

    // Each acquisition owns its cleanup. A late reply must never release
    // another attempt's lock after a mode change or Strict Mode remount.
    queue.current = queue.current.then(async () => {
      if (cancelled) return;
      try {
        acquired = Boolean(await adapter.lock?.(entityId));
      } catch {
        acquired = false;
      }
      if (acquired && !cancelled) setLockedEntityId(entityId);
    });

    const release = () => {
      if (cancelled) return queue.current;
      cancelled = true;
      queue.current = queue.current.then(async () => {
        if (!acquired) return;
        await waitForSave();
        try {
          await adapter.unlock?.(entityId);
        } catch {
          // Advisory locks also expire server-side.
        }
        setLockedEntityId(null);
      });
      return queue.current;
    };
    releaseRef.current = release;
    return () => { void release(); };
  }, [adapter, enabled, entityId, shouldLock, waitForSave]);

  return {
    hasLock: enabled && shouldLock && lockedEntityId === entityId,
    releaseCurrent: () => releaseRef.current(),
  };
}
