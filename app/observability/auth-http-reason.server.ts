// Request-local fact only: do not inspect or retain response bodies or headers.
import { AsyncLocalStorage } from "node:async_hooks";

const reason = new AsyncLocalStorage<{ staleLinkIdentity: boolean }>();

export async function observeAuthHttpReason<T>(work: () => Promise<T>) {
  const state = { staleLinkIdentity: false };
  const result = await reason.run(state, work);
  return { result, staleLinkIdentity: state.staleLinkIdentity };
}

export function markStaleLinkIdentity(): void {
  const state = reason.getStore();
  if (state) state.staleLinkIdentity = true;
}
