/** Presentation-only session identity. Never serialize or authorize with a raw session ID. */
export async function authSessionPresentationStamp(sessionId: string): Promise<string> {
  const payload = new TextEncoder().encode(JSON.stringify(["vico.auth-presentation.v1", sessionId]));
  const digest = await crypto.subtle.digest("SHA-256", payload);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}
