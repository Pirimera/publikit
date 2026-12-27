import { toast, type ToastCustomData } from '@publikit/ui/toast';
import { PeekToastCard } from './PeekToastCard';
import { LIVE_ACTIVITY_PEEK_MS } from './store';
import type { LiveActivityPeek } from './types';

/** Only dismiss notifications owned by this scope, even if publishers reuse ids. */
export function createPeekFallback() {
  const ids = new Map<string, string>();
  return {
    show(peek: LiveActivityPeek) {
      const data: ToastCustomData = {
        content: <PeekToastCard peek={peek} onDismiss={() => toast.dismiss(id)} />,
      };
      const id = toast({
        id: ids.get(peek.id),
        title: peek.title,
        description: peek.body,
        duration: LIVE_ACTIVITY_PEEK_MS,
        data,
        onDismiss: () => ids.delete(peek.id),
      });
      ids.set(peek.id, id);
    },
    clear() {
      for (const id of ids.values()) toast.dismiss(id);
      ids.clear();
    },
  };
}

export const showPeekToast = createPeekFallback().show;
