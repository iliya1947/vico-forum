// A best-effort same-origin notification, not an authentication observation.
// No identity, session ID, token, or consultation data is broadcast or stored.
const channelName = "vico-auth-session-changed-v1";
const message = "changed";

export function notifyAuthSessionChanged(): void {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") return;
  try {
    const channel = new BroadcastChannel(channelName);
    channel.postMessage(message);
    channel.close();
  } catch { /* Focus/visibility refresh remains the fallback. */ }
}

export function subscribeAuthSessionChanged(listener: () => void): () => void {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") return () => undefined;
  try {
    const channel = new BroadcastChannel(channelName);
    channel.onmessage = event => { if (event.data === message) listener(); };
    return () => channel.close();
  } catch { return () => undefined; }
}
