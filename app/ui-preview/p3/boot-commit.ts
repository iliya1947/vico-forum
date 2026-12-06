import { useLayoutEffect } from "react";
import type { DataRouter } from "react-router";

/** Do not render the initial RouterProvider fallback as a ready forum. */
export async function waitForPreviewRouter(router: DataRouter, signal?: AbortSignal) {
  signal?.throwIfAborted();
  if (router.state.initialized) return;
  await new Promise<void>((resolve, reject) => {
    const unsubscribe = router.subscribe(state => {
      if (!state.initialized) return;
      cleanup();
      resolve();
    });
    function cleanup() {
      unsubscribe();
      signal?.removeEventListener("abort", onAbort);
    }
    function onAbort() {
      cleanup();
      reject(signal?.reason);
    }
    signal?.addEventListener("abort", onAbort, { once: true });
  });
  signal?.throwIfAborted();
}

/** Placed beside an already initialized RouterProvider in the same root. */
export function PreviewBootCommit({ onCommit }: { onCommit: () => void }) {
  useLayoutEffect(onCommit, [onCommit]);
  return null;
}
