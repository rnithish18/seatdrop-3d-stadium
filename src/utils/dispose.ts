import { useEffect } from 'react';

interface DisposableResource {
  dispose: () => void;
}

const pendingDisposals = new WeakMap<DisposableResource, number>();

/**
 * StrictMode-safe deferred GPU disposal using a WeakMap cancel table.
 * Cancels pending disposal if React 19 StrictMode synchronously remounts the
 * exact resource, while real unmounts and venue/theme switches free VRAM.
 */
export function useSafeGpuDispose(
  resources: ReadonlyArray<DisposableResource | null | undefined>,
) {
  useEffect(() => {
    const active = resources.filter((r): r is DisposableResource => Boolean(r));
    for (const item of active) {
      const pending = pendingDisposals.get(item);
      if (pending !== undefined) {
        window.clearTimeout(pending);
        pendingDisposals.delete(item);
      }
    }
    return () => {
      for (const item of active) {
        const id = window.setTimeout(() => {
          pendingDisposals.delete(item);
          try {
            item.dispose();
          } catch {
            // ignore disposal errors on already-lost contexts
          }
        }, 0);
        pendingDisposals.set(item, id);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, resources);
}
